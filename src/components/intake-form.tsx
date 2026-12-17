"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { actingReviewer } from "@/lib/review";
import { APP_AREAS, isSolutionsDirectory, REQUEST_PURPOSES } from "@/lib/solutions-directory";
import { supabase } from "@/lib/supabase";
import { DEFAULT_TASKS, PRODUCTIVE_PROJECT } from "@/lib/types";
import { btnBrand, TYPE_STYLE } from "@/lib/type-style";
import { SelectMenu } from "./select-menu";
import { useStore } from "./store";

const field =
  "mt-1.5 w-full rounded-lg border border-line bg-white px-3 py-2 text-sm outline-none focus:border-copper";

export function IntakeForm() {
  const router = useRouter();
  const { actor, disciplines, people, refresh } = useStore();
  const [kind, setKind] = useState<"fix" | "project" | "agency">("fix");
  const [disciplineId, setDisciplineId] = useState("");
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [link, setLink] = useState("");
  const [breadth, setBreadth] = useState<"discipline" | "agency">("discipline");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [problem, setProblem] = useState("");
  const [scope, setScope] = useState("");
  const [done, setDone] = useState("");
  const [measure, setMeasure] = useState("");
  const [reviewDate, setReviewDate] = useState("");
  const [targetDate, setTargetDate] = useState("");
  const [taskListId, setTaskListId] = useState("");
  const [ownerId, setOwnerId] = useState("");
  const [isRock, setIsRock] = useState(false);
  const [purpose, setPurpose] = useState("");
  const [appArea, setAppArea] = useState("");
  const [notes, setNotes] = useState("");
  const [impact, setImpact] = useState("");

  const lead = useMemo(
    () => disciplines.find((discipline) => discipline.id === disciplineId),
    [disciplines, disciplineId],
  );
  const leadPerson = people.find((person) => person.id === lead?.owner_id);
  const reviewer = actingReviewer(people);
  const reviewerName = reviewer?.name ?? "the COO";
  const leadName = leadPerson?.role === "coo" ? reviewerName : leadPerson?.name;
  const directory = isSolutionsDirectory(disciplineId, disciplines);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!supabase || !actor) return;
    if (!disciplineId || !title.trim() || !description.trim()) {
      setError("Area, title, and description are required.");
      return;
    }
    if (directory && !purpose) {
      setError("Choose what this is for.");
      return;
    }
    setBusy(true);
    setError(null);

    const itemType = kind === "fix" ? "fix" : directory ? "project" : isRock ? "rock" : "project";
    const status = kind === "fix" ? "approved" : "proposed";
    const fixOwner = leadPerson?.role === "coo" ? reviewer?.id || lead?.owner_id || null : lead?.owner_id || null;

    const payload: Record<string, unknown> = {
      title: title.trim(),
      description: description.trim(),
      attachment_url: link.trim() || null,
      item_type: itemType,
      breadth: kind === "fix" || directory ? "discipline" : breadth,
      discipline_id: disciplineId,
      status,
      requester_name: actor.name,
      requester_email: actor.email,
      owner_id: directory || kind === "project" ? ownerId || null : fixOwner,
      sort_order: Date.now(),
    };

    if (directory) {
      payload.request_purpose = purpose;
      payload.app_area = appArea || null;
      payload.request_notes = notes.trim() || null;
      payload.impact = impact.trim() || null;
      payload.review_date = reviewDate || null;
      payload.target_date = targetDate || null;
    } else if (kind === "project") {
      payload.owner_id = ownerId || null;
      payload.problem = problem.trim() || null;
      payload.scope = scope.trim() || null;
      payload.definition_of_done = done.trim() || null;
      payload.success_measure = measure.trim() || null;
      payload.review_date = reviewDate || null;
      payload.target_date = targetDate || null;
      payload.productive_task_list_id = taskListId.trim() || null;
    }

    const { data, error: insertError } = await supabase.from("work_items").insert(payload).select("id").single();
    setBusy(false);
    if (insertError) {
      setError(insertError.message);
      return;
    }
    await refresh();
    router.push(`/work/${data.id}`);
  }

  if (!actor) {
    return (
      <p className="rounded-2xl border border-line bg-card px-5 py-4 text-sm">
        Choose your name in the sidebar before submitting a request.
      </p>
    );
  }

  return (
    <form onSubmit={submit} className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr]">
      <div className="rounded-2xl border border-line bg-card p-6 shadow-card">
        <p className="text-[11px] font-medium uppercase tracking-[0.16em] text-muted">Intake</p>
        <h1 className="mt-1 font-display text-3xl tracking-tight">What needs to happen?</h1>
        <span className="rule mt-3 block h-px w-16 bg-brand" />
        <p className="mt-2 text-sm text-muted">
          Fixes go straight to the discipline lead. New ideas, builds, and rocks wait for {reviewerName}. Agency issues are not tickets.
        </p>

        <fieldset className="mt-6 space-y-2">
          <legend className="text-sm font-medium">Type</legend>
          {(
            [
              ["fix", "Fix", "Restores something that already exists, inside one discipline."],
              ["project", "New idea or build", "Something new, cross-discipline, or more than about a day."],
              ["agency", "Agency issue", "A problem with no solution yet. It belongs on the ELT Issues List."],
            ] as const
          ).map(([value, label, note]) => (
            <label
              key={value}
              className={`block cursor-pointer rounded-xl border px-4 py-3 ${
                kind === value
                  ? value === "fix"
                    ? "border-[#CCA92C] bg-[#FBF6E3]"
                    : value === "project"
                      ? isRock && !directory
                        ? "border-[#FF6700] bg-[#FFF4EC]"
                        : "border-[#1F6B56] bg-[#E8F4F0]"
                      : "border-ink bg-paper"
                  : "border-line bg-card"
              }`}
            >
              <input
                type="radio"
                name="kind"
                className="mr-2"
                checked={kind === value}
                onChange={() => setKind(value)}
              />
              <span className="font-medium">
                {value === "agency" ? null : (
                  <span
                    className={`mr-2 inline-block h-2.5 w-2.5 rounded-sm ${
                      value === "fix" ? "bg-[#CCA92C]" : isRock && !directory ? "bg-[#FF6700]" : "bg-[#1F6B56]"
                    }`}
                    aria-hidden
                  />
                )}
                {label}
              </span>
              <span className="mt-1 block pl-6 text-sm text-muted">{note}</span>
            </label>
          ))}
        </fieldset>

        {kind === "agency" ? (
          <div className="mt-6 rounded-xl border border-bronze/30 bg-[#F8F1EA] px-4 py-4 text-sm leading-6">
            Do not submit this as a ticket. Put it on the ELT Issues List for IDS at L10, or talk to someone on the ELT.
            If IDS turns it into a project, that project comes back through this form.
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <label className="block text-sm font-medium">
              Area
              <SelectMenu
                ariaLabel="Area"
                className="mt-1.5"
                placeholder="Select a discipline"
                value={disciplineId}
                onChange={(value) => {
                  setDisciplineId(value);
                  const next = disciplines.find((discipline) => discipline.id === value);
                  if (next && isSolutionsDirectory(value, disciplines) && !ownerId && next.owner_id) {
                    setOwnerId(next.owner_id);
                  }
                }}
                options={disciplines.map((discipline) => ({ value: discipline.id, label: discipline.name }))}
              />
            </label>
            {leadName && (
              <p className="text-sm text-muted">
                {leadPerson?.role === "coo"
                  ? `${lead?.name ?? "This area"} goes to ${reviewerName}.`
                  : `${leadName} owns this queue.`}
              </p>
            )}
            <label className="block text-sm font-medium">
              Title
              <input className={field} value={title} onChange={(event) => setTitle(event.target.value)} required />
            </label>
            <label className="block text-sm font-medium">
              Description
              <textarea className={`${field} min-h-32`} value={description} onChange={(event) => setDescription(event.target.value)} required />
            </label>
            <label className="block text-sm font-medium">
              Link
              <input className={field} value={link} onChange={(event) => setLink(event.target.value)} placeholder="https://" />
            </label>
            {kind === "project" && !directory && (
              <>
                <label className="block text-sm font-medium">
                  Reach
                  <SelectMenu
                    ariaLabel="Reach"
                    className="mt-1.5"
                    value={breadth}
                    onChange={(value) => setBreadth(value as "discipline" | "agency")}
                    options={[
                      { value: "discipline", label: "One discipline" },
                      { value: "agency", label: "Agency-wide" },
                    ]}
                  />
                </label>
                <div className={`rounded-xl border px-3 py-3 ${isRock ? "border-[#FF6700] bg-[#FFF4EC]" : "border-[#1F6B56]/30 bg-[#E8F4F0]"}`}>
                  <label className="block text-sm font-medium">
                    Is it a Rock?
                    <SelectMenu
                      ariaLabel="Is it a Rock?"
                      className="mt-1.5"
                      value={isRock ? "yes" : "no"}
                      onChange={(value) => setIsRock(value === "yes")}
                      options={[
                        { value: "no", label: "No" },
                        { value: "yes", label: "Yes" },
                      ]}
                    />
                  </label>
                  <p className={`mt-2 text-sm font-medium ${isRock ? TYPE_STYLE.rock.label : TYPE_STYLE.project.label}`}>
                    {isRock ? "Rock" : "Project"}
                  </p>
                </div>
                <p className="text-sm text-muted">
                  Yes or no, this goes to {reviewerName} for review. It becomes Active after that, once the details are filled in.
                </p>
              </>
            )}
            {(directory || kind === "project") && (
              <div className={`space-y-3 rounded-xl p-4 ${directory ? (kind === "fix" ? TYPE_STYLE.fix.wash : TYPE_STYLE.project.wash) : isRock ? TYPE_STYLE.rock.wash : TYPE_STYLE.project.wash}`}>
                <label className="block text-sm font-medium">
                  Owner
                  <SelectMenu
                    ariaLabel="Owner"
                    className="mt-1.5"
                    placeholder="Select an owner"
                    value={ownerId}
                    onChange={setOwnerId}
                    options={people.filter((person) => person.active).map((person) => ({ value: person.id, label: person.name }))}
                  />
                </label>
                {directory ? (
                  <>
                    <label className="block text-sm font-medium">
                      What is this for? <span className="text-copper">*</span>
                      <SelectMenu
                        ariaLabel="What is this for?"
                        className="mt-1.5"
                        keepOrder
                        placeholder="Select a category..."
                        value={purpose}
                        onChange={setPurpose}
                        options={REQUEST_PURPOSES.map((option) => ({ value: option, label: option }))}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Where in the app?
                      <SelectMenu
                        ariaLabel="Where in the app?"
                        className="mt-1.5"
                        keepOrder
                        placeholder="Select where in the app..."
                        value={appArea}
                        onChange={setAppArea}
                        options={APP_AREAS.map((option) => ({ value: option, label: option }))}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      What should we know?
                      <textarea
                        className={field}
                        value={notes}
                        placeholder="Describe the change, bug, or content gap"
                        onChange={(event) => setNotes(event.target.value)}
                      />
                    </label>
                    <label className="block text-sm font-medium">
                      Impact
                      <textarea
                        className={field}
                        value={impact}
                        placeholder="Who is blocked? How often does this come up?"
                        onChange={(event) => setImpact(event.target.value)}
                      />
                    </label>
                    <label className="block text-sm font-medium">Review date<input type="date" className={field} value={reviewDate} onChange={(event) => setReviewDate(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Target date<input type="date" className={field} value={targetDate} onChange={(event) => setTargetDate(event.target.value)} /></label>
                  </>
                ) : (
                  <>
                    <label className="block text-sm font-medium">Impact Statement/The 'Why'<textarea className={field} value={problem} onChange={(event) => setProblem(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Scope<textarea className={field} value={scope} onChange={(event) => setScope(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Definition of done<textarea className={field} value={done} onChange={(event) => setDone(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Success measure<input className={field} value={measure} onChange={(event) => setMeasure(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Review date<input type="date" className={field} value={reviewDate} onChange={(event) => setReviewDate(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Target date<input type="date" className={field} value={targetDate} onChange={(event) => setTargetDate(event.target.value)} /></label>
                    <label className="block text-sm font-medium">Productive task list ID<input className={field} value={taskListId} onChange={(event) => setTaskListId(event.target.value)} /></label>
                  </>
                )}
              </div>
            )}
            {error && <p className="text-sm text-copper">{error}</p>}
            <button
              type="submit"
              disabled={busy}
              className={btnBrand}
            >
              {busy ? "Submitting…" : kind === "fix" ? "Send to the lead" : `Send to ${reviewerName}`}
            </button>
          </div>
        )}
      </div>

      <aside className="space-y-4">
        <div className="rounded-2xl border border-line bg-card p-5 text-sm leading-6">
          <p className="font-medium">Where this goes</p>
          <ul className="mt-2 list-disc space-y-1 pl-4 text-muted">
            <li>A fix lands in the discipline lead’s queue.</li>
            <li>A new idea, build, or rock waits for {reviewerName}, even if a lead submits it.</li>
            <li>It becomes Active after review, once the owner and project details are filled in.</li>
          </ul>
        </div>
        <div className="rounded-2xl border border-line bg-card p-5 text-sm leading-6">
          <p className="font-medium">Productive, when it becomes Active</p>
          <p className="mt-2 text-muted">
            The task list is created in {PRODUCTIVE_PROJECT}, named exactly like the project. Default tasks:
          </p>
          <ol className="mt-2 list-decimal space-y-1 pl-4 text-muted">
            {DEFAULT_TASKS.map((task) => (
              <li key={task}>{task}</li>
            ))}
          </ol>
          <p className="mt-3 text-muted">
            Status does not sync from Productive yet. Paste the task list ID on the project so a later sync can find it.
          </p>
        </div>
      </aside>
    </form>
  );
}
