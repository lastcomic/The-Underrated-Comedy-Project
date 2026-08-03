import React from "react";

export function StatusBadge({ status }: { status: string }) {
  let badgeClass = "text-muted-foreground border-muted-foreground";

  switch (status) {
    case 'inbox':
      badgeClass = "bg-muted text-muted-foreground border-transparent";
      break;
    case 'researching':
      badgeClass = "bg-blue-100 text-blue-800 border-transparent dark:bg-blue-900 dark:text-blue-300";
      break;
    case 'scoring':
    case 'drafting':
      badgeClass = "bg-amber-100 text-amber-800 border-transparent dark:bg-amber-900 dark:text-amber-300";
      break;
    case 'awaiting_approval':
      badgeClass = "bg-transparent text-primary border-primary border-2";
      break;
    case 'approved':
      badgeClass = "bg-green-100 text-green-800 border-transparent dark:bg-green-900 dark:text-green-300";
      break;
    case 'published':
      badgeClass = "bg-secondary text-secondary-foreground border-transparent";
      break;
    case 'rejected':
      badgeClass = "bg-destructive text-destructive-foreground border-transparent";
      break;
    default:
      badgeClass = "bg-gray-100 text-gray-800 border-transparent";
  }

  const LABELS: Record<string, string> = {
    inbox: 'New',
    researching: 'Researching',
    scoring: 'Research Complete',
    drafting: 'Drafting',
    awaiting_approval: 'Awaiting Approval',
    approved: 'Approved',
    published: 'Published',
    rejected: 'Rejected',
  };
  const label = LABELS[status] || status.split('_').map(w => w.charAt(0).toUpperCase() + w.slice(1)).join(' ');

  return (
    <span className={`inline-flex items-center justify-center font-mono text-xs px-2 py-1 rounded-full border ${badgeClass}`}>
      {label}
    </span>
  );
}
