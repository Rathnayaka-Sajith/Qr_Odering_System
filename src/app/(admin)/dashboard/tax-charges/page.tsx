'use client';

import { useState, type ReactNode } from 'react';
import { BadgeCheck, Calculator, Receipt, SlidersHorizontal } from 'lucide-react';
import {
  calculatePreview, initialDraft, profileReady, sampleDate, sampleSerial, validClassification, validTin,
  type ChargeDraft,
} from '@/lib/restaurant-charges';

const invoiceGuide = 'https://www.ird.gov.lk/en/publications/Gazette_Documents/2026_2481-22_E.pdf';
const invoiceEffectiveDate = 'https://www.ird.gov.lk/en/publications/Gazette_Documents/2026_2500_106_E.pdf';
const ssclGuide = 'https://www.ird.gov.lk/en/Lists/Latest%20News%20%20Notices/Attachments/780/PN_SSCL_2026-04_1_E.pdf';
const field = 'glass-input mt-1.5 block w-full rounded-xl border border-gray-300/70 px-3 py-2.5 text-sm text-gray-900 focus-visible:outline-orange-500 disabled:opacity-50 dark:border-white/15 dark:text-white';
const note = 'text-sm leading-relaxed text-gray-600 dark:text-gray-400';
const panel = 'glass-card min-w-0 space-y-5 rounded-2xl border border-gray-200/75 p-5 dark:border-white/10 sm:p-6';
const check = 'flex items-start gap-2 text-sm font-medium';
const checkInput = 'mt-0.5 size-4 shrink-0 accent-orange-600';
const formatter = new Intl.NumberFormat('en-LK', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const lkr = (value: number) => formatter.format(value / 100);

function Field({ label, children }: { label: string; children: ReactNode }) {
  return <label className="block min-w-0 text-sm font-medium">{label}{children}</label>;
}

function Amount({ label, value, onChange, max = 100 }: {
  label: string; value: string; onChange: (value: string) => void; max?: number;
}) {
  return <Field label={label}><input className={field} type="number" min="0" max={max} step="0.01"
    value={value} onChange={event => onChange(event.target.value)} /></Field>;
}

function Row({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className={`flex justify-between gap-3 ${strong ? 'border-t border-slate-200 pt-2 font-bold' : ''}`}>
      <dt>{label}</dt><dd className="shrink-0 tabular-nums">{lkr(value)}</dd>
    </div>
  );
}

function ReceiptPreview({ draft }: { draft: ChargeDraft }) {
  const bill = calculatePreview(draft);
  const title = bill.vatActive ? 'TAX INVOICE' : 'RECEIPT';
  return (
    <article aria-label={`Dine-in sample ${title.toLowerCase()}`}
      className="overflow-hidden rounded-2xl border border-slate-200 bg-white text-slate-800 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-slate-300 px-4 py-3">
        <span className="text-sm font-semibold">Dine-in · LKR 2,000.00 order</span>
        <span className="rounded-full bg-amber-100 px-2 py-1 text-xs font-semibold text-amber-900">Sample only</span>
      </div>
      <div className="space-y-4 p-4 text-sm">
        <h3 className="text-lg font-extrabold tracking-wide">{title}</h3>
        <div className="space-y-1 break-words text-xs">
          <p className="font-semibold">{draft.legalName.trim() || 'Sample restaurant'}</p>
          {draft.legalAddress.trim() && <p className="whitespace-pre-line">{draft.legalAddress}</p>}
          {bill.vatActive && (
            <>
              <p>Supplier TIN · {draft.tin}</p>
              {draft.vatRegistration.trim() && <p>VAT registration · {draft.vatRegistration}</p>}
              <p>Invoice serial · <span className="font-mono">{sampleSerial(draft.classification)}</span></p>
              <p>Invoice date · {sampleDate}</p>
              <p>Date of supply · {sampleDate}</p>
            </>
          )}
        </div>
        <dl className="space-y-2">
          <Row label={bill.vatActive ? 'Menu subtotal excluding VAT' : 'Menu subtotal'} value={bill.vatActive ? bill.netMenu : bill.subtotal} />
          {(!bill.vatActive || draft.compoundVat) && bill.serviceCharge > 0 && <Row label="Service charge" value={bill.serviceCharge} />}
          {(!bill.vatActive || draft.compoundVat) && bill.passedSscl > 0 && <Row label="SSCL pass-through" value={bill.passedSscl} />}
          {bill.vatActive && (
            <>
              <Row label="Value excluding VAT" value={bill.invoiceNet} />
              <Row label={`VAT @ ${Number(draft.vatRate) || 0}%`} value={bill.totalVat} />
              {bill.menuVat > 0 && <Row label="VAT included in menu prices" value={bill.menuVat} />}
            </>
          )}
          <Row label={bill.vatActive ? 'Tax invoice total (LKR)' : 'Total payable (LKR)'} value={bill.vatActive ? bill.invoiceTotal : bill.payable} strong />
        </dl>
        {bill.vatActive && bill.outsideInvoice > 0 && (
          <dl className="space-y-2 rounded-lg bg-slate-50 p-3">
            {bill.serviceCharge > 0 && <Row label="Service charge outside tax invoice" value={bill.serviceCharge} />}
            {bill.passedSscl > 0 && <Row label="SSCL outside tax invoice" value={bill.passedSscl} />}
            <Row label="Total payable (LKR)" value={bill.payable} strong />
          </dl>
        )}
        {bill.sscl > 0 && draft.ssclTreatment === 'absorb' && (
          <p className="border-t border-dashed border-slate-200 pt-2 text-xs text-slate-600">
            SSCL absorbed by restaurant · LKR {lkr(bill.sscl)}
          </p>
        )}
      </div>
    </article>
  );
}

export default function TaxChargesPage() {
  const [draft, setDraft] = useState(initialDraft);
  const ready = profileReady(draft);
  const vatEnabled = draft.registration === 'vat' && ready;
  const ssclEnabled = draft.registration !== 'unregistered' && ready;
  const update = <K extends keyof ChargeDraft>(key: K, value: ChargeDraft[K]) =>
    setDraft(current => ({ ...current, [key]: value }));

  return (
    <div className="space-y-6 text-gray-900 dark:text-white">
      <header>
        <h1 className="text-2xl font-bold">Tax &amp; Charges</h1>
        <p className={`mt-1 ${note}`}>Preview your restaurant’s VAT, SSCL, and service charge on a sample dine-in bill.</p>
      </header>

      <div className="grid items-start gap-6 2xl:grid-cols-[minmax(0,1fr)_minmax(350px,460px)]">
        <div className="min-w-0 space-y-6">
          <section className={panel} aria-labelledby="tax-profile">
            <h2 id="tax-profile" className="flex items-center gap-2 text-lg font-semibold"><BadgeCheck size={20} className="text-orange-500" aria-hidden />Tax registration</h2>
            <fieldset className="space-y-2">
              <legend className="mb-2 text-sm font-semibold">Tax registration status</legend>
              {([['unregistered', 'Unregistered / Non-Taxable'], ['sscl', 'SSCL Registered Only'], ['vat', 'VAT & SSCL Registered']] as const).map(([value, label]) => (
                <label key={value} className={check}>
                  <input className={checkInput} type="radio" name="tax-registration" checked={draft.registration === value}
                    onChange={() => update('registration', value)} />{label}
                </label>
              ))}
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Taxpayer Identification Number (TIN)">
                <input className={field} inputMode="numeric" autoComplete="off" pattern="[0-9]{9}" maxLength={9} required={draft.registration !== 'unregistered'}
                  placeholder="9 digits" value={draft.tin} aria-invalid={draft.tin !== '' && !validTin(draft.tin)}
                  onChange={event => update('tin', event.target.value.replace(/\D/g, ''))} />
              </Field>
              <Field label="VAT registration number (if distinct)">
                <input className={field} disabled={draft.registration !== 'vat'} maxLength={50}
                  value={draft.vatRegistration} onChange={event => update('vatRegistration', event.target.value)} />
              </Field>
              <Field label="Registered legal business name">
                <input className={field} required={draft.registration !== 'unregistered'} maxLength={200} value={draft.legalName}
                  onChange={event => update('legalName', event.target.value)} />
              </Field>
              <Field label="IRD invoice classification code (QQQQ)">
                <input className={field} disabled={draft.registration !== 'vat'} required={draft.registration === 'vat'} maxLength={15}
                  pattern="[A-Z0-9]{1,15}" value={draft.classification}
                  aria-invalid={draft.registration === 'vat' && !validClassification(draft.classification)}
                  onChange={event => update('classification', event.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))} />
              </Field>
            </div>
            <Field label="Registered legal address">
              <textarea className={field} rows={2} required={draft.registration !== 'unregistered'} maxLength={300}
                value={draft.legalAddress} onChange={event => update('legalAddress', event.target.value)} />
            </Field>
            <p className={note}>Use the name and address on the registration certificate. Invoice classification allows 1–15 letters or numbers.</p>
            {!ready && draft.registration !== 'unregistered' && (
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">Complete the 9-digit TIN, legal name, address{draft.registration === 'vat' ? ', and classification code' : ''} to unlock tax settings.</p>
            )}
            <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-orange-700 dark:text-orange-300">
              <a href={invoiceGuide} target="_blank" rel="noreferrer" className="underline">Invoice specification</a>
              <a href={invoiceEffectiveDate} target="_blank" rel="noreferrer" className="underline">October 2026 effective date</a>
            </div>
          </section>

          <section className={panel} aria-labelledby="pricing-rates">
            <h2 id="pricing-rates" className="flex items-center gap-2 text-lg font-semibold"><Calculator size={20} className="text-orange-500" aria-hidden />VAT &amp; SSCL</h2>
            <fieldset disabled={!vatEnabled} className="space-y-4 disabled:opacity-60">
              <legend className="mb-2 text-sm font-semibold">VAT</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Menu pricing mode">
                  <select className={field} value={draft.pricing} onChange={event => update('pricing', event.target.value as ChargeDraft['pricing'])}>
                    <option value="exclusive">Tax-exclusive · add VAT at checkout</option>
                    <option value="inclusive">Tax-inclusive · extract included VAT</option>
                  </select>
                </Field>
                <Amount label="VAT rate (%)" value={draft.vatRate} max={100} onChange={value => update('vatRate', value)} />
              </div>
              <label className={check}>
                <input type="checkbox" className={checkInput} checked={draft.compoundVat}
                  onChange={event => update('compoundVat', event.target.checked)} />Include taxable service charge and passed-through SSCL in the VAT base
              </label>
              {draft.pricing === 'inclusive' && <p className={note}>Included VAT is extracted from standard-rated menu prices using rate ÷ (100 + rate), or 9/59 at 18%.</p>}
            </fieldset>
            <fieldset disabled={!ssclEnabled} className="space-y-3 border-t border-gray-200 pt-3 disabled:opacity-60 dark:border-white/10">
              <legend className="pr-2 text-sm font-semibold">Social Security Contribution Levy (SSCL)</legend>
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label="Customer treatment">
                  <select className={field} value={draft.ssclTreatment} onChange={event => update('ssclTreatment', event.target.value as ChargeDraft['ssclTreatment'])}>
                    <option value="absorb">Absorb internally</option><option value="pass">Pass through in sample bill</option>
                  </select>
                </Field>
                <Field label="Liable turnover basis">
                  <select className={field} value={draft.ssclBase} onChange={event => update('ssclBase', event.target.value as ChargeDraft['ssclBase'])}>
                    <option value="service">Services · 100% liable · 2.50% effective</option>
                    <option value="retail">Retail · 50% liable · 1.25% effective</option>
                  </select>
                </Field>
              </div>
            </fieldset>
            <p className={note}>The SSCL registration threshold changed on 1 July 2026 to LKR 9 million per quarter or LKR 36 million over four consecutive quarters. Confirm the applicable turnover basis and billing treatment for your business. <a className="underline" href={ssclGuide} target="_blank" rel="noreferrer">IRD SSCL notice</a></p>
          </section>

          <section className={panel} aria-labelledby="order-charges">
            <h2 id="order-charges" className="flex items-center gap-2 text-lg font-semibold"><SlidersHorizontal size={20} className="text-orange-500" aria-hidden />Dine-in service charge</h2>
            <div className="max-w-xs">
              <Amount label="Service charge (%)" value={draft.serviceRate} onChange={value => update('serviceRate', value)} />
            </div>
            <p className={note}>Enter 0 to turn the service charge off.</p>
          </section>
        </div>

        <section className={panel} aria-labelledby="bill-preview">
          <div>
            <h2 id="bill-preview" className="flex items-center gap-2 text-lg font-semibold"><Receipt size={20} className="text-orange-500" aria-hidden />Bill preview</h2>
            <p className={`mt-1 ${note}`}>Changes here only affect the sample bill.</p>
          </div>
          <ReceiptPreview draft={draft} />
        </section>
      </div>
    </div>
  );
}
