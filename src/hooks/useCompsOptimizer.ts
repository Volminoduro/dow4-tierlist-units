import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { DEFAULT_ARMY_FRAME } from '../sim/armySim';
import { type CompMetaSnapshot, runFactionCompOptimization } from '../sim/compOptimizer';
import {
  clearLocalCompSnapshot,
  getLoadedSharedPool,
  getSharedSnapshot,
  loadLocalCompSnapshot,
  loadSharedCompsPool,
  makeCompsPoolKey,
  saveLocalCompSnapshot,
} from '../sim/compsPool';
import type { CompsPoolFile } from '../sim/compsPoolKey';
import type {
  ArmyConstraints,
  ArmyFrame,
  Dow4Unit,
  SimSettings,
  UnitDuelSummary,
} from '../types/dow4';

export type DeepenMode = 'once' | '30s' | '120s' | '300s' | 'infinite';

export const DEEPEN_DURATION_MS: Record<DeepenMode, number | null> = {
  once: null,
  '30s': 30_000,
  '120s': 120_000,
  '300s': 300_000,
  infinite: null,
};

export function formatLoopClock(ms: number): string {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const m = Math.floor(totalSec / 60);
  const s = totalSec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

const COMPS_PREF_KEY = 'dow4_comps_prefs_v1';

interface CompsPrefs {
  frame: ArmyFrame;
  budget: number;
  includeCommander: boolean;
  useBestWargear: boolean;
}

function loadCompsPrefs(defaultWargear: boolean): CompsPrefs {
  try {
    const raw = localStorage.getItem(COMPS_PREF_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      return {
        frame: parsed.frame === 'budget' ? 'budget' : DEFAULT_ARMY_FRAME,
        budget: typeof parsed.budget === 'number' ? parsed.budget : 4000,
        includeCommander: typeof parsed.includeCommander === 'boolean' ? parsed.includeCommander : true,
        useBestWargear: typeof parsed.useBestWargear === 'boolean' ? parsed.useBestWargear : defaultWargear,
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    frame: DEFAULT_ARMY_FRAME,
    budget: 4000,
    includeCommander: true,
    useBestWargear: defaultWargear,
  };
}

export interface CompsOptimizerController {
  frame: ArmyFrame;
  setFrame: (f: ArmyFrame) => void;
  budget: number;
  setBudget: (b: number) => void;
  includeCommander: boolean;
  setIncludeCommander: (v: boolean) => void;
  useBestWargear: boolean;
  setUseBestWargear: (v: boolean) => void;
  constraints: ArmyConstraints;
  poolKey: string;
  hasSharedEntry: boolean;
  snapshot: CompMetaSnapshot | null;
  snapshotSource: 'shared' | 'local' | 'computed';
  sharedGeneratedAt: string | null;
  deepenMode: DeepenMode;
  setDeepenMode: (m: DeepenMode) => void;
  deepenRunning: boolean;
  loopAddedGens: number;
  loopElapsedMs: number;
  remainingMs: number | null;
  startDeepen: () => void;
  stopDeepen: () => void;
  resetLocalPool: () => void;
}

export function useCompsOptimizer(
  units: Dow4Unit[],
  summaries: Record<string, UnitDuelSummary>,
  bestVariantByUnit: Record<string, string>,
  settings: SimSettings,
  shouldActivate: boolean
): CompsOptimizerController {
  const initPrefs = useMemo(() => loadCompsPrefs(settings.wargearMode !== 'base'), []);
  const [frame, setFrame] = useState<ArmyFrame>(initPrefs.frame);
  const [budget, setBudget] = useState<number>(initPrefs.budget);
  const [includeCommander, setIncludeCommander] = useState<boolean>(initPrefs.includeCommander);
  const [useBestWargear, setUseBestWargear] = useState<boolean>(initPrefs.useBestWargear);

  const [sharedPool, setSharedPool] = useState<CompsPoolFile | null>(() => getLoadedSharedPool());
  const [sharedPoolReady, setSharedPoolReady] = useState<boolean>(() => getLoadedSharedPool() !== null);
  const [snapshot, setSnapshot] = useState<CompMetaSnapshot | null>(null);
  const [snapshotSource, setSnapshotSource] = useState<'shared' | 'local' | 'computed'>('shared');
  const [sharedGeneratedAt, setSharedGeneratedAt] = useState<string | null>(null);

  const [deepenMode, setDeepenMode] = useState<DeepenMode>('infinite');
  const [deepenRunning, setDeepenRunning] = useState<boolean>(false);
  const [loopAddedGens, setLoopAddedGens] = useState<number>(0);
  const [loopElapsedMs, setLoopElapsedMs] = useState<number>(0);

  const loopActiveRef = useRef<boolean>(false);
  const loopRunIdRef = useRef<number>(0);
  const loopTimerRef = useRef<number | null>(null);
  const loopClockRef = useRef<number | null>(null);
  const loopStartedAtRef = useRef<number>(0);
  const latestSnapRef = useRef<CompMetaSnapshot | null>(null);
  const pendingStartRef = useRef<boolean>(false);

  useEffect(() => {
    latestSnapRef.current = snapshot;
  }, [snapshot]);

  const stopDeepen = useCallback(() => {
    pendingStartRef.current = false;
    loopActiveRef.current = false;
    loopRunIdRef.current += 1;
    if (loopTimerRef.current !== null) {
      window.clearTimeout(loopTimerRef.current);
      loopTimerRef.current = null;
    }
    if (loopClockRef.current !== null) {
      window.clearInterval(loopClockRef.current);
      loopClockRef.current = null;
    }
    setDeepenRunning(false);
  }, []);

  useEffect(() => () => stopDeepen(), [stopDeepen]);

  // Charge le pool partagé dès que l'onglet Compositions est visité ou que l'utilisateur lance la boucle depuis la TopBar
  const [everActivated, setEverActivated] = useState<boolean>(shouldActivate);
  useEffect(() => {
    if (shouldActivate) setEverActivated(true);
  }, [shouldActivate]);

  useEffect(() => {
    if (!everActivated || sharedPoolReady) return;
    let cancelled = false;
    loadSharedCompsPool().then((pool) => {
      if (cancelled) return;
      setSharedPool(pool);
      setSharedPoolReady(true);
    });
    return () => {
      cancelled = true;
    };
  }, [everActivated, sharedPoolReady]);

  useEffect(() => {
    try {
      localStorage.setItem(
        COMPS_PREF_KEY,
        JSON.stringify({ frame, budget, includeCommander, useBestWargear })
      );
    } catch {
      // ignore storage errors
    }
  }, [frame, budget, includeCommander, useBestWargear]);

  const constraints: ArmyConstraints = useMemo(
    () => ({
      frame,
      maxBudget: frame === 'budget' ? budget : Number.POSITIVE_INFINITY,
      popCap: settings.popCap,
      maxCommanders: includeCommander ? 1 : 0,
    }),
    [frame, budget, settings.popCap, includeCommander]
  );

  const poolKey = useMemo(
    () => makeCompsPoolKey(settings, constraints, includeCommander, useBestWargear),
    [settings, constraints, includeCommander, useBestWargear]
  );

  const sharedEntry = useMemo(() => getSharedSnapshot(sharedPool, poolKey), [sharedPool, poolKey]);

  // Interrompt toute boucle en cours si le scénario (poolKey) change
  useEffect(() => {
    stopDeepen();
  }, [poolKey, stopDeepen]);

  // Charge le snapshot : 1) sauvegarde locale approfondie, 2) pool partagé pré-calculé, 3) calcul local 2 gén.
  useEffect(() => {
    if (!everActivated || !sharedPoolReady) return;

    const localSnap = loadLocalCompSnapshot(poolKey);
    if (localSnap && localSnap.generationsRun >= (sharedEntry?.snapshot.generationsRun ?? 0)) {
      latestSnapRef.current = localSnap;
      setSnapshot(localSnap);
      setSnapshotSource('local');
      setSharedGeneratedAt(sharedEntry?.generatedAt ?? null);
      return;
    }

    if (sharedEntry) {
      latestSnapRef.current = sharedEntry.snapshot;
      setSnapshot(sharedEntry.snapshot);
      setSnapshotSource('shared');
      setSharedGeneratedAt(sharedEntry.generatedAt);
      return;
    }

    const next = runFactionCompOptimization(
      units,
      summaries,
      bestVariantByUnit,
      settings,
      {
        constraints,
        includeCommander,
        useBestWargear,
        generations: 2,
      },
      null
    );
    latestSnapRef.current = next;
    setSnapshot(next);
    setSnapshotSource('computed');
    setSharedGeneratedAt(null);
  }, [
    everActivated,
    sharedPoolReady,
    sharedEntry,
    poolKey,
    units,
    summaries,
    bestVariantByUnit,
    settings,
    constraints,
    includeCommander,
    useBestWargear,
  ]);

  const runDeepenWithSnapshot = useCallback(
    (baseSnapshot: CompMetaSnapshot) => {
      if (deepenMode === 'once') {
        const next = runFactionCompOptimization(
          units,
          summaries,
          bestVariantByUnit,
          settings,
          {
            constraints,
            includeCommander,
            useBestWargear,
            generations: 3,
          },
          baseSnapshot
        );
        saveLocalCompSnapshot(poolKey, next);
        latestSnapRef.current = next;
        setSnapshot(next);
        setSnapshotSource('local');
        return;
      }

      stopDeepen();
      const runId = ++loopRunIdRef.current;
      const durationMs = DEEPEN_DURATION_MS[deepenMode];
      loopActiveRef.current = true;
      loopStartedAtRef.current = Date.now();
      setDeepenRunning(true);
      setLoopAddedGens(0);
      setLoopElapsedMs(0);

      const activeKey = poolKey;
      const activeConstraints = constraints;
      const activeSettings = settings;
      const activeIncludeCmd = includeCommander;
      const activeBestWg = useBestWargear;

      loopClockRef.current = window.setInterval(() => {
        if (!loopActiveRef.current || loopRunIdRef.current !== runId) return;
        const elapsed = Date.now() - loopStartedAtRef.current;
        setLoopElapsedMs(elapsed);
        if (durationMs !== null && elapsed >= durationMs) {
          stopDeepen();
        }
      }, 500);

      const step = () => {
        if (!loopActiveRef.current || loopRunIdRef.current !== runId) return;
        const currentSnap = latestSnapRef.current;
        if (!currentSnap) {
          stopDeepen();
          return;
        }

        const next = runFactionCompOptimization(
          units,
          summaries,
          bestVariantByUnit,
          activeSettings,
          {
            constraints: activeConstraints,
            includeCommander: activeIncludeCmd,
            useBestWargear: activeBestWg,
            generations: 1,
          },
          currentSnap
        );

        if (!loopActiveRef.current || loopRunIdRef.current !== runId) return;

        saveLocalCompSnapshot(activeKey, next);
        latestSnapRef.current = next;
        setSnapshot(next);
        setSnapshotSource('local');
        setLoopAddedGens((g) => g + 1);

        const elapsed = Date.now() - loopStartedAtRef.current;
        setLoopElapsedMs(elapsed);

        if (durationMs !== null && elapsed >= durationMs) {
          stopDeepen();
          return;
        }

        loopTimerRef.current = window.setTimeout(step, 20);
      };

      loopTimerRef.current = window.setTimeout(step, 20);
    },
    [
      deepenMode,
      units,
      summaries,
      bestVariantByUnit,
      settings,
      constraints,
      includeCommander,
      useBestWargear,
      poolKey,
      stopDeepen,
    ]
  );

  // Démarre automatiquement si l'utilisateur a cliqué "Lancer" depuis la TopBar avant que le pool ne soit chargé
  useEffect(() => {
    if (pendingStartRef.current && snapshot) {
      pendingStartRef.current = false;
      runDeepenWithSnapshot(snapshot);
    }
  }, [snapshot, runDeepenWithSnapshot]);

  const startDeepen = useCallback(() => {
    if (!latestSnapRef.current) {
      pendingStartRef.current = true;
      setEverActivated(true);
      return;
    }
    runDeepenWithSnapshot(latestSnapRef.current);
  }, [runDeepenWithSnapshot]);

  const resetLocalPool = useCallback(() => {
    stopDeepen();
    clearLocalCompSnapshot(poolKey);
    if (sharedEntry) {
      latestSnapRef.current = sharedEntry.snapshot;
      setSnapshot(sharedEntry.snapshot);
      setSnapshotSource('shared');
      setSharedGeneratedAt(sharedEntry.generatedAt);
      return;
    }
    const next = runFactionCompOptimization(
      units,
      summaries,
      bestVariantByUnit,
      settings,
      {
        constraints,
        includeCommander,
        useBestWargear,
        generations: 2,
      },
      null
    );
    latestSnapRef.current = next;
    setSnapshot(next);
    setSnapshotSource('computed');
  }, [
    stopDeepen,
    poolKey,
    sharedEntry,
    units,
    summaries,
    bestVariantByUnit,
    settings,
    constraints,
    includeCommander,
    useBestWargear,
  ]);

  const durationMs = DEEPEN_DURATION_MS[deepenMode];
  const remainingMs = durationMs !== null ? Math.max(0, durationMs - loopElapsedMs) : null;

  return {
    frame,
    setFrame,
    budget,
    setBudget,
    includeCommander,
    setIncludeCommander,
    useBestWargear,
    setUseBestWargear,
    constraints,
    poolKey,
    hasSharedEntry: Boolean(sharedEntry),
    snapshot,
    snapshotSource,
    sharedGeneratedAt,
    deepenMode,
    setDeepenMode,
    deepenRunning,
    loopAddedGens,
    loopElapsedMs,
    remainingMs,
    startDeepen,
    stopDeepen,
    resetLocalPool,
  };
}
