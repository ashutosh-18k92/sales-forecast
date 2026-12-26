"use client";

import { type FormEvent, memo } from "react";
import { useScenariosTabModel } from "./useStudioModel";

const ScenariosTabView = memo(function ScenariosTabView() {
  const {
    active,
    items,
    scenarioName,
    setScenarioName,
    submitSaveScenario,
    loadScenario,
    deleteScenario,
  } = useScenariosTabModel();

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    submitSaveScenario();
  };

  return (
    <div className={`studio-pane studio-pane-scenarios${active ? " active" : ""}`}>
      <p className="storage-note">
        Saved locally in your browser&apos;s memory (<code>localStorage</code>) — no server or
        database required.
      </p>
      <form className="save-form" onSubmit={handleSubmit}>
        <input
          type="text"
          placeholder="e.g. Weekend Rush 80-Seat..."
          maxLength={40}
          required
          value={scenarioName}
          onChange={(e) => setScenarioName(e.target.value)}
        />
        <button type="submit" className="btn btn-primary">
          Save
        </button>
      </form>

      <div className="scenario-list">
        {items.length === 0 ? (
          <div className="empty-scenarios">
            No saved scenarios yet.
            <br />
            Tune the parameters and save one here to compare configurations side-by-side.
          </div>
        ) : (
          items.map((sc) => (
            <div key={sc.key} className="scenario-item">
              <div className="scenario-top">
                <span className="scenario-name">{sc.name}</span>
                <span className="scenario-sales">{sc.salesText}</span>
              </div>
              <div className="scenario-meta">{sc.metaText}</div>
              <div className="scenario-actions">
                <button type="button" className="btn-tiny" onClick={() => loadScenario(sc.index)}>
                  Load Setup
                </button>
                <button
                  type="button"
                  className="btn-tiny danger"
                  onClick={() => deleteScenario(sc.index)}
                >
                  Delete
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
});

export default ScenariosTabView;
