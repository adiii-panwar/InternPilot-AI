import React, { memo } from "react";
import { Link } from "react-router-dom";
import { internships as demoInternships, statuses } from "./data";

function ApplicationTrackerPage({
  apps,
  internships = demoInternships,
  isDemo = true,
  onNotesChange,
  onDelete,
  track,
  changeStatus,
}) {
  return (
    <>
      <div className="page-heading">
        <span className="eyebrow">KEEP EVERY STEP IN VIEW</span>
        <h1>Application tracker</h1>
        <p>Drag cards between stages or change their status from the menu.</p>
      </div>
      <label className="add-application">
        <span>Add an opportunity to your board</span>
        <select
          defaultValue=""
          aria-label="Add application"
          onChange={(event) => {
            if (event.target.value) track(Number(event.target.value));
            event.target.value = "";
          }}
        >
          <option value="">Choose an internship…</option>
          {internships.map((role) => (
            <option key={role.id} value={role.id}>{role.title} — {role.company}</option>
          ))}
        </select>
      </label>
      <div className="kanban">
        {statuses.map((status) => {
          const applications = apps.filter((application) => application.status === status);
          return (
            <section
              className="kanban-column card"
              key={status}
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                const id = Number(event.dataTransfer.getData("text/plain"));
                if (Number.isSafeInteger(id)) changeStatus(id, status);
              }}
            >
              <div className="column-heading">
                <h3>{status}</h3>
                <span>{applications.length}</span>
              </div>
              {applications.length === 0 ? (
                <p className="column-empty">No applications in this stage.</p>
              ) : (
                applications.map((application) => (
                  <article
                    className="task"
                    key={application.id}
                    draggable
                    onDragStart={(event) => event.dataTransfer.setData("text/plain", String(application.id))}
                  >
                    <span className="eyebrow">{isDemo ? "DEMO APPLICATION" : "APPLICATION"}</span>
                    <Link to={`/app/role/${application.id}`}>
                      {internships.find((role) => role.id === application.id)?.title ?? "Internship"}
                    </Link>
                    <small>{application.date}</small>
                    <label className="sr-only" htmlFor={`status-${application.id}`}>Application status</label>
                    <select
                      id={`status-${application.id}`}
                      value={application.status}
                      onChange={(event) => changeStatus(application.id, event.target.value)}
                    >
                      {statuses.map((item) => <option key={item}>{item}</option>)}
                    </select>
                    <label className="sr-only" htmlFor={`notes-${application.id}`}>Private application notes</label>
                    <textarea
                      id={`notes-${application.id}`}
                      placeholder="Private notes"
                      value={application.notes}
                      onChange={(event) => onNotesChange(application.id, event.target.value)}
                    />
                    <button
                      className="delete-button"
                      onClick={() => {
                        if (confirm("Delete application?")) {
                          onDelete(application.id);
                        }
                      }}
                    >
                      Remove application
                    </button>
                  </article>
                )))}
            </section>
          );
        })}
      </div>
    </>
  );
}

export default memo(ApplicationTrackerPage);
