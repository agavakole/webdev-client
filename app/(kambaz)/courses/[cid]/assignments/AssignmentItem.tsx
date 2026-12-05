"use client";

import Link from "next/link";
import { FaFileAlt, FaTrash } from "react-icons/fa";

export default function AssignmentItem({
  cid,
  aid,
  title,
  details,
  onDelete,
  canEdit = true,
}: {
  cid: string;
  aid: string;
  title: string;
  details: string;
  onDelete: () => void;
  canEdit?: boolean;
}) {

  const removeAssignment = () => {
    const confirmed = window.confirm(
      "Are you sure you want to delete this assignment?",
    );

    if (confirmed) {
      onDelete();
    }
  };

  return (
    <li className="wd-assignment-list-item mb-3 flex items-start gap-3 border border-neutral-300 border-l-[3px] border-l-green-600 p-3">
      <FaFileAlt className="mt-1 shrink-0 text-xl text-green-700" />

      <div className="flex-1">
        {canEdit ? <Link href={`/courses/${cid}/assignments/${aid}`} className="wd-assignment-link font-semibold text-neutral-900 no-underline">{title}</Link> : <span className="font-semibold">{title}</span>}

        <div className="mt-1 text-sm text-neutral-600">{details}</div>
      </div>

      {canEdit && <button type="button" onClick={removeAssignment} className="text-red-600" aria-label="Delete assignment" title="Delete assignment"><FaTrash /></button>}
    </li>
  );
}
