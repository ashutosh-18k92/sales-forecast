"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  CONFIGURABLE_PARAM_KEYS,
  type ConfigurableParamKey,
  DEFAULT_MASTER_CONFIG,
  type MasterParamConfig,
  PARAM_CONFIG_META,
  PARAM_CONFIG_META_MAP,
  type ParamConfigGroup,
  type ParamControlConfig,
} from "@/lib/paramConfig";
import { resolveSteps } from "@/components/ui/stepMath";
import type { TabOption } from "@/components/ui/TabBar";
import { useSimulationStore } from "@/store/simulationStore";

export type ParamConfigField = keyof ParamControlConfig;

export type DraftRowStrings = Record<ParamConfigField, string>;
export type MasterConfigDraft = Record<ConfigurableParamKey, DraftRowStrings>;

export interface SettingsRowViewModel {
  key: ConfigurableParamKey;
  label: string;
  unitHint?: string;
  hardRangeText: string;
  dynamicMaxNote?: string;
  allowDecimal: boolean;
  values: DraftRowStrings;
  effectiveStepText: string;
  error: string | null;
}

const VALID_GROUPS = new Set<ParamConfigGroup>(["schedule", "capacity", "costs"]);

export function masterConfigToDraft(config: MasterParamConfig): MasterConfigDraft {
  const draft = {} as MasterConfigDraft;
  for (const key of CONFIGURABLE_PARAM_KEYS) {
    const c = config[key];
    draft[key] = {
      min: String(c.min),
      max: String(c.max),
      stepSizeUnit: String(c.stepSizeUnit),
      stepSizeCoarse: String(c.stepSizeCoarse),
      stepSizeFine: String(c.stepSizeFine),
    };
  }
  return draft;
}

export function parseDraftRow(row: DraftRowStrings): ParamControlConfig | null {
  const min = Number(row.min.trim());
  const max = Number(row.max.trim());
  const stepSizeUnit = Number(row.stepSizeUnit.trim());
  const stepSizeCoarse = Number(row.stepSizeCoarse.trim());
  const stepSizeFine = Number(row.stepSizeFine.trim());

  if (
    row.min.trim() === "" ||
    row.max.trim() === "" ||
    row.stepSizeUnit.trim() === "" ||
    row.stepSizeCoarse.trim() === "" ||
    row.stepSizeFine.trim() === "" ||
    !Number.isFinite(min) ||
    !Number.isFinite(max) ||
    !Number.isFinite(stepSizeUnit) ||
    !Number.isFinite(stepSizeCoarse) ||
    !Number.isFinite(stepSizeFine)
  ) {
    return null;
  }

  return { min, max, stepSizeUnit, stepSizeCoarse, stepSizeFine };
}

export function validateDraftRow(
  key: ConfigurableParamKey,
  row: DraftRowStrings
): string | null {
  const meta = PARAM_CONFIG_META_MAP[key];
  const parsed = parseDraftRow(row);
  if (!parsed) return "All 5 fields must be valid numbers.";

  const { min, max, stepSizeUnit, stepSizeCoarse, stepSizeFine } = parsed;

  if (!meta.allowDecimal) {
    if (!Number.isInteger(min) || !Number.isInteger(max)) {
      return "Min and Max must be whole numbers.";
    }
    if (!Number.isInteger(stepSizeUnit)) {
      return "Step unit must be a whole number.";
    }
  }

  if (min < meta.hardMin) return `Min cannot be below ${meta.hardMin}.`;
  if (max > meta.hardMax) return `Max cannot exceed ${meta.hardMax.toLocaleString("en-US")}.`;
  if (min >= max) return "Min must be strictly less than Max.";
  if (stepSizeUnit <= 0) return "Unit must be greater than 0.";
  if (!Number.isInteger(stepSizeCoarse) || stepSizeCoarse < 1) {
    return "Slider × must be a whole number ≥ 1.";
  }
  if (!Number.isInteger(stepSizeFine) || stepSizeFine < 1) {
    return "± × must be a whole number ≥ 1.";
  }

  return null;
}

export function validateMasterDraft(
  draft: MasterConfigDraft
): Partial<Record<ConfigurableParamKey, string>> {
  const errors: Partial<Record<ConfigurableParamKey, string>> = {};
  for (const key of CONFIGURABLE_PARAM_KEYS) {
    const err = validateDraftRow(key, draft[key]);
    if (err) errors[key] = err;
  }
  return errors;
}

export function draftToMasterConfig(draft: MasterConfigDraft): MasterParamConfig | null {
  const out = {} as MasterParamConfig;
  for (const key of CONFIGURABLE_PARAM_KEYS) {
    if (validateDraftRow(key, draft[key]) !== null) return null;
    const parsed = parseDraftRow(draft[key]);
    if (!parsed) return null;
    out[key] = parsed;
  }
  return out;
}

export function isDraftEqualToConfig(
  draft: MasterConfigDraft,
  config: MasterParamConfig
): boolean {
  for (const key of CONFIGURABLE_PARAM_KEYS) {
    const parsed = parseDraftRow(draft[key]);
    if (!parsed) return false;
    const c = config[key];
    if (
      parsed.min !== c.min ||
      parsed.max !== c.max ||
      parsed.stepSizeUnit !== c.stepSizeUnit ||
      parsed.stepSizeCoarse !== c.stepSizeCoarse ||
      parsed.stepSizeFine !== c.stepSizeFine
    ) {
      return false;
    }
  }
  return true;
}

export function buildSettingsGroupRows(
  group: ParamConfigGroup,
  draft: MasterConfigDraft,
  errors: Partial<Record<ConfigurableParamKey, string>>
): SettingsRowViewModel[] {
  return PARAM_CONFIG_META.filter((m) => m.group === group).map((meta) => {
    const row = draft[meta.key];
    const parsed = parseDraftRow(row);
    const effective = parsed ? resolveSteps(parsed) : null;
    const effectiveStepText = effective
      ? `Slider: ${effective.coarseStep.toLocaleString("en-US")} · ±: ${effective.fineStep.toLocaleString("en-US")}`
      : "Invalid step";

    return {
      key: meta.key,
      label: meta.label,
      unitHint: meta.unitHint,
      hardRangeText: `${meta.hardMin}–${meta.hardMax.toLocaleString("en-US")}`,
      dynamicMaxNote: meta.dynamicMaxNote,
      allowDecimal: Boolean(meta.allowDecimal),
      values: row,
      effectiveStepText,
      error: errors[meta.key] ?? null,
    };
  });
}

export function useSettingsModel() {
  const open = useSimulationStore((s) => s.settingsOpen);
  const masterConfig = useSimulationStore((s) => s.masterConfig);
  const closeSettings = useSimulationStore((s) => s.closeSettings);
  const saveMasterConfig = useSimulationStore((s) => s.saveMasterConfig);

  const [activeGroup, setActiveGroup] = useState<ParamConfigGroup>("schedule");
  const [draft, setDraft] = useState<MasterConfigDraft>(() => masterConfigToDraft(masterConfig));

  // Re-initialize isolated draft every time drawer opens
  useEffect(() => {
    if (open) {
      setDraft(masterConfigToDraft(masterConfig));
    }
  }, [open, masterConfig]);

  const errors = useMemo(() => validateMasterDraft(draft), [draft]);
  const totalErrorCount = Object.keys(errors).length;

  const isDirty = useMemo(
    () => !isDraftEqualToConfig(draft, masterConfig),
    [draft, masterConfig]
  );

  const isAlreadyDefault = useMemo(
    () => isDraftEqualToConfig(draft, DEFAULT_MASTER_CONFIG),
    [draft]
  );

  const tabs: TabOption[] = useMemo(() => {
    const countGroupErrors = (group: ParamConfigGroup) =>
      PARAM_CONFIG_META.filter((m) => m.group === group && errors[m.key]).length;

    const sErr = countGroupErrors("schedule");
    const cErr = countGroupErrors("capacity");
    const oErr = countGroupErrors("costs");

    return [
      { id: "schedule", label: "Schedule", badgeCount: sErr > 0 ? sErr : undefined },
      { id: "capacity", label: "Capacity", badgeCount: cErr > 0 ? cErr : undefined },
      { id: "costs", label: "Costs", badgeCount: oErr > 0 ? oErr : undefined },
    ];
  }, [errors]);

  const rows = useMemo(
    () => buildSettingsGroupRows(activeGroup, draft, errors),
    [activeGroup, draft, errors]
  );

  const selectGroup = useCallback((id: string) => {
    if (VALID_GROUPS.has(id as ParamConfigGroup)) {
      setActiveGroup(id as ParamConfigGroup);
    }
  }, []);

  const updateField = useCallback(
    (key: ConfigurableParamKey, field: ParamConfigField, rawValue: string) => {
      setDraft((prev) => ({
        ...prev,
        [key]: {
          ...prev[key],
          [field]: rawValue,
        },
      }));
    },
    []
  );

  const resetGroupToDefaults = useCallback(() => {
    setDraft((prev) => {
      const next = { ...prev };
      for (const meta of PARAM_CONFIG_META) {
        if (meta.group === activeGroup) {
          const def = DEFAULT_MASTER_CONFIG[meta.key];
          next[meta.key] = {
            min: String(def.min),
            max: String(def.max),
            stepSizeUnit: String(def.stepSizeUnit),
            stepSizeCoarse: String(def.stepSizeCoarse),
            stepSizeFine: String(def.stepSizeFine),
          };
        }
      }
      return next;
    });
  }, [activeGroup]);

  const resetAllToDefaults = useCallback(() => {
    setDraft(masterConfigToDraft(DEFAULT_MASTER_CONFIG));
  }, []);

  const cancel = useCallback(() => {
    setDraft(masterConfigToDraft(masterConfig));
    closeSettings();
  }, [masterConfig, closeSettings]);

  const save = useCallback(() => {
    const parsed = draftToMasterConfig(draft);
    if (!parsed) return;
    saveMasterConfig(parsed);
  }, [draft, saveMasterConfig]);

  return {
    open,
    tabs,
    activeGroup,
    selectGroup,
    rows,
    totalErrorCount,
    isDirty,
    isAlreadyDefault,
    updateField,
    resetGroupToDefaults,
    resetAllToDefaults,
    cancel,
    save,
  };
}
