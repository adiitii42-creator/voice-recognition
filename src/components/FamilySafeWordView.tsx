import React, { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  PhoneCall,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
} from 'lucide-react';
import { FamilyContact } from '../types';

interface FamilySafeWordViewProps {
  safeWord: string;
  onUpdateSafeWord: (phrase: string) => void;
  contacts: FamilyContact[];
  onAddContact: (contact: Omit<FamilyContact, 'id' | 'lastVerifiedAt'>) => void;
  onRemoveContact: (id: string) => void;
  onToggleContactVerified: (id: string) => void;
  onChecklistCompleted: () => void;
}

const CHECKLIST_STEPS = [
  {
    id: 'step-pause',
    title: 'Pause & Resist Immediate Urgency',
    detail: 'Ignore demands for secrecy or "act within 10 minutes" threats. Take 60 seconds to verify.',
  },
  {
    id: 'step-safeword',
    title: 'Request Your Private Family SafeWord',
    detail: 'Ask the caller for your pre-agreed phrase. Remember: a phrase alone does NOT guarantee identity if overheard or leaked.',
  },
  {
    id: 'step-callback',
    title: 'Hang Up & Dial Their Previously Saved Phone Number',
    detail: 'Never call back the incoming caller ID. Dial the number you saved months ago in your own address book.',
  },
  {
    id: 'step-second-channel',
    title: 'Confirm via an Independent Second Channel',
    detail: 'Send a quick message or video call on a separate trusted app, or ask another relative to confirm their whereabouts.',
  },
  {
    id: 'step-hold-funds',
    title: 'Confirm Before Transferring Money or Credentials',
    detail: 'Only release funds or sensitive data after independent two-channel confirmation succeeds.',
  },
];

export const FamilySafeWordView: React.FC<FamilySafeWordViewProps> = ({
  safeWord,
  onUpdateSafeWord,
  contacts,
  onAddContact,
  onRemoveContact,
  onToggleContactVerified,
  onChecklistCompleted,
}) => {
  const [phraseDraft, setPhraseDraft] = useState(safeWord);
  const [showPhrase, setShowPhrase] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const [selectedContactId, setSelectedContactId] = useState<string>(contacts[0]?.id || '');
  const [requestType, setRequestType] = useState<string>('Urgent money / wire transfer');
  const [checkedSteps, setCheckedSteps] = useState<Record<string, boolean>>({});

  // Add contact form
  const [showAddForm, setShowAddForm] = useState(false);
  const [newName, setNewName] = useState('');
  const [newRelation, setNewRelation] = useState('');
  const [newPhone, setNewPhone] = useState('');
  const [newBackup, setNewBackup] = useState('');

  const selectedContact = contacts.find((c) => c.id === selectedContactId) || contacts[0];

  const completedStepCount = CHECKLIST_STEPS.filter((s) => checkedSteps[s.id]).length;
  const independentlyVerified =
    Boolean(checkedSteps['step-callback']) &&
    Boolean(checkedSteps['step-second-channel']) &&
    Boolean(checkedSteps['step-hold-funds']);

  const handleSavePhrase = (e: React.FormEvent) => {
    e.preventDefault();
    onUpdateSafeWord(phraseDraft.trim());
    setSavedNotice(true);
    window.setTimeout(() => setSavedNotice(false), 2500);
  };

  const handleToggleStep = (stepId: string) => {
    const next = { ...checkedSteps, [stepId]: !checkedSteps[stepId] };
    setCheckedSteps(next);
    const allDone = CHECKLIST_STEPS.every((s) => next[s.id]);
    if (allDone) {
      onChecklistCompleted();
    }
  };

  const handleCreateContact = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim() || !newPhone.trim()) return;
    onAddContact({
      name: newName.trim(),
      relationship: newRelation.trim() || 'Family Member',
      savedPhone: newPhone.trim(),
      backupChannel: newBackup.trim() || 'In-person or video callback',
      verificationStatus: 'Verified',
      notes: 'Saved trusted callback contact',
    });
    setNewName('');
    setNewRelation('');
    setNewPhone('');
    setNewBackup('');
    setShowAddForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Unverified Identity Warning Banner */}
      {!independentlyVerified ? (
        <div
          role="alert"
          className="rounded-xl border border-amber-500/45 bg-amber-950/25 p-4 sm:p-5 flex items-start gap-3"
        >
          <ShieldAlert className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-sm sm:text-base font-semibold text-amber-200">
              Identity Not Yet Independently Verified
            </h2>
            <p className="text-xs sm:text-sm text-amber-100/85 leading-relaxed">
              Do not send money, buy gift cards, or share verification codes yet. A shared SafeWord
              alone does not guarantee identity—always confirm via the family member’s previously
              saved phone number or a separate trusted channel.
            </p>
          </div>
        </div>
      ) : (
        <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/25 p-4 sm:p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
          <div>
            <h2 className="font-display text-sm sm:text-base font-semibold text-emerald-200">
              Independent Verification Workflow Completed
            </h2>
            <p className="text-xs sm:text-sm text-emerald-100/85 mt-0.5">
              You confirmed both the callback to {selectedContact?.name || 'your contact'}’s saved
              number and an independent second channel before taking action.
            </p>
          </div>
        </div>
      )}

      {/* SafeWord Config + Visual Trust Network */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Private Family Verification Phrase */}
        <div className="lg:col-span-5 glass-surface rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-violet-400">
            <KeyRound className="w-5 h-5" />
            <h3 className="font-display text-base font-semibold text-slate-100">
              1. Private Family Verification Phrase
            </h3>
          </div>
          <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
            Choose an unexpected, memorable phrase known only to your household (never a pet’s name
            or birthday). Stored locally in this browser for demo readiness—never shared externally.
          </p>

          <form onSubmit={handleSavePhrase} className="space-y-3">
            <div className="relative">
              <input
                type={showPhrase ? 'text' : 'password'}
                value={phraseDraft}
                onChange={(e) => setPhraseDraft(e.target.value)}
                placeholder="e.g., Blue lantern cedar seven"
                aria-label="Private family verification phrase"
                className="w-full rounded-lg bg-[#050814] border border-slate-700/80 px-3.5 py-2.5 pr-10 text-sm text-slate-100 placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button
                type="button"
                onClick={() => setShowPhrase((v) => !v)}
                aria-label={showPhrase ? 'Hide SafeWord phrase' : 'Show SafeWord phrase'}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-slate-400 hover:text-slate-200"
              >
                {showPhrase ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
            <div className="flex items-center justify-between gap-3">
              <button
                type="submit"
                className="px-4 py-2 rounded-lg text-xs font-semibold bg-violet-600 hover:bg-violet-500 text-white transition-colors"
              >
                Save SafeWord
              </button>
              {savedNotice && (
                <span className="text-xs text-emerald-400">Phrase updated locally</span>
              )}
            </div>
          </form>

          <div className="pt-3 border-t border-slate-800/80 space-y-1.5 text-xs text-slate-400">
            <p className="font-medium text-slate-300">Protocol Safety Rule</p>
            <p>
              Even if a caller knows your SafeWord, always verify unusual financial or emergency
              requests with an independent callback—phrases can be overheard or leaked in chats.
            </p>
          </div>
        </div>

        {/* Visual Family Trust Network */}
        <div className="lg:col-span-7 glass-surface rounded-xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-blue-400">
              <Users className="w-5 h-5" />
              <h3 className="font-display text-base font-semibold text-slate-100">
                2. Family Trust Network
              </h3>
            </div>
            <button
              type="button"
              onClick={() => setShowAddForm((v) => !v)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Trusted Contact</span>
            </button>
          </div>

          {/* Visual Network Hub SVG + Contact Nodes */}
          <div className="rounded-xl bg-[#050814]/80 border border-slate-800/80 p-4">
            <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex flex-col items-center text-center shrink-0 sm:w-36">
                <div className="w-12 h-12 rounded-full bg-gradient-to-br from-blue-600 to-violet-600 flex items-center justify-center text-white border border-blue-400/40">
                  <ShieldCheck className="w-6 h-6" />
                </div>
                <span className="text-xs font-semibold text-slate-100 mt-2">Household Hub</span>
                <span className="text-[11px] text-slate-400">
                  {safeWord ? 'SafeWord Active' : 'Set Phrase'}
                </span>
              </div>

              <div className="hidden sm:flex items-center flex-1 justify-center">
                <div className="h-px w-full bg-gradient-to-r from-blue-500/60 via-violet-500/60 to-blue-500/60" />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 flex-1 w-full">
                {contacts.slice(0, 3).map((contact) => (
                  <button
                    key={contact.id}
                    type="button"
                    onClick={() => setSelectedContactId(contact.id)}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      selectedContact?.id === contact.id
                        ? 'bg-blue-600/15 border-blue-500/40'
                        : 'bg-slate-900/60 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      {contact.avatarUrl ? (
                        <img
                          src={contact.avatarUrl}
                          alt={contact.name}
                          referrerPolicy="no-referrer"
                          className="w-9 h-9 rounded-full object-cover border border-slate-700 shrink-0"
                        />
                      ) : (
                        <div className="w-9 h-9 rounded-full bg-slate-800 flex items-center justify-center text-xs font-semibold text-blue-300 shrink-0">
                          {contact.name.slice(0, 2).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-slate-100 truncate">
                          {contact.name}
                        </p>
                        <p className="text-[11px] text-slate-400 truncate">
                          {contact.relationship}
                        </p>
                      </div>
                    </div>
                    <p
                      className={`text-[11px] font-medium mt-2 ${
                        contact.verificationStatus === 'Verified'
                          ? 'text-emerald-400'
                          : 'text-amber-400'
                      }`}
                    >
                      {contact.verificationStatus}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </div>

          {showAddForm && (
            <form
              onSubmit={handleCreateContact}
              className="rounded-lg bg-[#050814] border border-slate-800 p-4 grid grid-cols-1 sm:grid-cols-2 gap-3"
            >
              <input
                type="text"
                required
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                placeholder="Full Name (e.g., Uncle David)"
                className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                value={newRelation}
                onChange={(e) => setNewRelation(e.target.value)}
                placeholder="Relationship (e.g., Father, Sister)"
                className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                required
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="Previously Saved Phone Number"
                className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <input
                type="text"
                value={newBackup}
                onChange={(e) => setNewBackup(e.target.value)}
                placeholder="Independent Backup Channel (e.g., Signal / Video)"
                className="rounded-lg bg-slate-900 border border-slate-700 px-3 py-2 text-xs text-slate-100"
              />
              <div className="sm:col-span-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddForm(false)}
                  className="px-3 py-1.5 rounded-md text-xs text-slate-400 hover:text-slate-200"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3.5 py-1.5 rounded-md text-xs font-semibold bg-blue-600 hover:bg-blue-500 text-white"
                >
                  Save Contact
                </button>
              </div>
            </form>
          )}

          {/* Full Trusted Contact List */}
          <div className="divide-y divide-slate-800/80">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {contact.avatarUrl ? (
                    <img
                      src={contact.avatarUrl}
                      alt={contact.name}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-full object-cover border border-slate-700 shrink-0"
                    />
                  ) : (
                    <div className="w-10 h-10 rounded-full bg-slate-800 flex items-center justify-center text-xs font-semibold text-blue-300 shrink-0">
                      {contact.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 text-sm font-medium text-slate-100">
                      <span className="truncate">{contact.name}</span>
                      <span className="text-xs text-slate-500">· {contact.relationship}</span>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-400 mt-0.5">
                      <span className="font-mono tabular-nums">{contact.savedPhone}</span>
                      <span aria-hidden="true">·</span>
                      <span>Backup: {contact.backupChannel}</span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onToggleContactVerified(contact.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium border transition-colors ${
                      contact.verificationStatus === 'Verified'
                        ? 'border-emerald-500/35 text-emerald-300 bg-emerald-950/20'
                        : 'border-amber-500/35 text-amber-300 bg-amber-950/20'
                    }`}
                  >
                    {contact.verificationStatus}
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveContact(contact.id)}
                    aria-label={`Remove ${contact.name}`}
                    className="p-1.5 rounded-md text-slate-500 hover:text-red-400 hover:bg-slate-800/60 transition-colors"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            Privacy guarantee: VoiceShield never automatically dials, texts, or shares contact data without your explicit manual action.
          </p>
        </div>
      </div>

      {/* Emergency Request Verification Workflow */}
      <section className="glass-surface rounded-xl p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-800/80 pb-4">
          <div>
            <h3 className="font-display text-lg font-semibold text-slate-100">
              3. Emergency Request Verification Checklist
            </h3>
            <p className="text-xs sm:text-sm text-slate-400 mt-0.5">
              Use this step-by-step protocol whenever someone requests urgent money, credentials, or emergency assistance.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              aria-label="Select family member who supposedly called"
              value={selectedContact?.id || ''}
              onChange={(e) => setSelectedContactId(e.target.value)}
              className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs text-slate-100"
            >
              {contacts.map((c) => (
                <option key={c.id} value={c.id}>
                  Caller claims to be: {c.name}
                </option>
              ))}
            </select>

            <select
              aria-label="Select type of request"
              value={requestType}
              onChange={(e) => setRequestType(e.target.value)}
              className="rounded-lg bg-[#050814] border border-slate-700 px-3 py-2 text-xs text-slate-100"
            >
              <option>Urgent money / wire transfer</option>
              <option>Accident / bail / hospital emergency</option>
              <option>OTP / banking password request</option>
              <option>Digital gift cards or crypto transfer</option>
            </select>
          </div>
        </div>

        {/* Selected contact callback reminder */}
        {selectedContact && (
          <div className="rounded-lg bg-[#050814]/90 border border-slate-800 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <PhoneCall className="w-5 h-5 text-blue-400 shrink-0" />
              <div className="text-xs sm:text-sm">
                <span className="text-slate-400">Independent callback target for </span>
                <span className="font-semibold text-slate-100">{selectedContact.name}: </span>
                <span className="font-mono tabular-nums text-blue-300">
                  {selectedContact.savedPhone}
                </span>
              </div>
            </div>
            <span className="text-xs text-slate-400">
              Second channel: {selectedContact.backupChannel}
            </span>
          </div>
        )}

        <div className="space-y-2.5">
          {CHECKLIST_STEPS.map((step, index) => {
            const checked = Boolean(checkedSteps[step.id]);
            return (
              <label
                key={step.id}
                className={`flex items-start gap-3.5 p-4 rounded-xl border cursor-pointer transition-colors ${
                  checked
                    ? 'bg-emerald-950/20 border-emerald-500/35'
                    : 'bg-[#050814]/65 border-slate-800/80 hover:border-slate-700'
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => handleToggleStep(step.id)}
                  className="mt-0.5 rounded border-slate-600 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                />
                <div className="space-y-1 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-100">
                      0{index + 1}. {step.title}
                    </span>
                    {checked ? (
                      <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    ) : (
                      <AlertTriangle className="w-4 h-4 text-slate-600 shrink-0" />
                    )}
                  </div>
                  <p className="text-xs text-slate-400 leading-relaxed">{step.detail}</p>
                </div>
              </label>
            );
          })}
        </div>

        <div className="flex items-center justify-between text-xs text-slate-400 pt-1">
          <span className="font-mono tabular-nums">
            Progress: {completedStepCount} / {CHECKLIST_STEPS.length} steps verified
          </span>
          <button
            type="button"
            onClick={() => setCheckedSteps({})}
            className="text-slate-400 hover:text-slate-200 underline underline-offset-4"
          >
            Reset Checklist
          </button>
        </div>
      </section>
    </div>
  );
};
