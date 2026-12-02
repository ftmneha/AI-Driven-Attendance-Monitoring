import { Check, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useState } from 'react';
import { ContinuousTabs } from '../vendor/watermelon/ContinuousTabs';

const ROLES = [
  { id: 'admin', label: 'Admin', blurb: 'Oversees the programme. Sees every centre, uploads for any of them, and reviews alerts.' },
  { id: 'officer', label: 'Monitoring officer', short: 'Officer', blurb: 'Works the alert queue across all centres: opens the evidence, changes status and leaves remarks.' },
  { id: 'manager', label: 'Centre manager', short: 'Manager', blurb: 'Reports sessions for one centre and can follow its alerts, without changing them.' }
];

// MASTER_PLAN v2.0 Section 3.1 permission matrix. Value: true = full, false = none, string = scoped access.
const ACTIONS = [
  { action: 'View centres, attendance, inventory and alerts', admin: 'All centres', officer: 'All centres', manager: 'Own centre' },
  { action: 'Upload a photo and reported attendance', admin: 'Any centre', officer: 'Any centre', manager: 'Own centre' },
  { action: 'Open a stored photo', admin: 'Any centre', officer: 'Any centre', manager: 'Own centre' },
  { action: 'Change an alert’s status or add a remark', admin: true, officer: true, manager: 'Read only' }
];

function Access({ value }) {
  const allowed = value !== false && value !== 'Read only';
  return (
    <motion.span
      initial={{ scale: 0.6, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 500, damping: 24 }}
      className={`inline-flex shrink-0 items-center gap-2 rounded-full px-3 py-1 text-sm font-semibold whitespace-nowrap ${
        allowed ? 'bg-sage/15 text-sage' : 'bg-ink-soft/10 text-ink-soft'
      }`}
    >
      {allowed ? <Check className="size-4" aria-hidden="true" /> : <X className="size-4" aria-hidden="true" />}
      {value === true ? 'Yes' : value === false ? 'No' : value}
    </motion.span>
  );
}

export default function Roles() {
  const [role, setRole] = useState('admin');
  const current = ROLES.find(r => r.id === role);

  return (
    <section id="roles" className="bg-paper-deep scroll-mt-16 py-24 sm:py-32" aria-labelledby="roles-title">
      <div className="mx-auto grid max-w-7xl gap-12 px-5 sm:px-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div>
          <h2 id="roles-title" className="font-display text-5xl leading-[0.95] font-extrabold sm:text-6xl">
            Each role sees what it needs, and no more
          </h2>
          <p className="text-ink-soft mt-5 max-w-md text-lg">
            Access is checked on the server for every request, not just hidden in the interface. A manager who asks for
            another centre’s data is refused.
          </p>
          <div className="mt-9">
            <ContinuousTabs id="role-tabs" label="Role" tabs={ROLES} value={role} onChange={setRole} />
          </div>
          <AnimatePresence mode="wait" initial={false}>
            <motion.p
              key={role}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2 }}
              className="mt-6 max-w-md text-base leading-relaxed"
            >
              {current.blurb}
            </motion.p>
          </AnimatePresence>
        </div>

        <ul className="border-rule bg-paper-raised divide-rule divide-y self-start rounded-[24px] border" aria-label={`What a ${current.label.toLowerCase()} can do`}>
          {ACTIONS.map(row => (
            <li key={row.action} className="flex items-center justify-between gap-4 px-5 py-4 sm:px-7">
              <span className="text-[15px] sm:text-base">{row.action}</span>
              <Access key={`${role}-${row.action}`} value={row[role]} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
