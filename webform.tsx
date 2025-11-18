import React, { useEffect, useMemo, useRef, useState } from "react"

/**
 * Vantis Online Form for Prescription Requests (Folgerezept)
 * CHANGELOG v1.5:
 * - Upgraded Frontend: Date-Picker ausgebaut, Input verhalten gefixed, Endpoint dynamisch auf practiceID umgestellt, Datums-Display auf Seite 3 in MMMM-Format. Improved error handling.

 * CHANGELOG v1.4:
 * - Upgraded Frontend: Telefon mit Beispielangabe, Normalisierung um Leerzeichen/Klammern/Schrägstriche vor API Call, added DatePicker, show Practice-Display name

 * CHANGELOG v1.3:
 * - Upgraded API to task-api-v3.yaml
 * - Example Website Link: https://pink-building-639856.framer.app/wail-playground/prescription-submission?practice_id=VMD&practice_display=Mariendorf

 * CHANGELOG v1.2:
 * - Neuer URL-Parameter `practice-display` (optional), wird NICHT übermittelt.
 * - Anzeigename erscheint im Header und im Review ("Praxis"); Praxis-ID bleibt separat sichtbar.

 * CHANGELOG v1.1:
 * - Removed former Step 3 (Info). Info text moved to confirmation screen.
 * - Review step now contains only two actions: Bearbeiten (back) and Jetzt senden (submit).
 * - Steps now: 1) Personal data & consent  2) Medication(s)  3) Review  4) Confirmation
 */

// ---- Styles ---------------------------------------------------------------

const styles = `
  * {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'Roboto', 'Oxygen', 'Ubuntu', 'Cantarell', 'Fira Sans', 'Droid Sans', 'Helvetica Neue', sans-serif;
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }

  .app-container {
    min-height: 100vh;
    background: linear-gradient(to bottom right, #f9fafb, #ffffff, #f9fafb);
    color: #111827;
  }

  .header {
    position: sticky;
    top: 0;
    z-index: 10;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    border-bottom: 1px solid rgba(229, 231, 235, 0.8);
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
  }

  .header-content {
    max-width: 28rem;
    margin: 0 auto;
    padding: 1rem;
  }

  .header-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0.5rem;
  }

  .header-title {
    font-size: 1.125rem;
    font-weight: 600;
    color: #111827;
  }

  .practice-id {
    font-size: 0.75rem;
    color: #4b5563;
    background: #f3f4f6;
    padding: 0.25rem 0.5rem;
    border-radius: 0.375rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  .practice-id-warning {
    font-size: 0.75rem;
    color: #b45309;
    background: #fef3c7;
    padding: 0.25rem 0.5rem;
    border-radius: 0.375rem;
    border: 1px solid #fde68a;
  }

  .main {
    max-width: 28rem;
    margin: 0 auto;
    padding: 1.5rem 1rem 6rem;
  }

  .footer {
    position: fixed;
    bottom: 0;
    left: 0;
    right: 0;
    border-top: 1px solid #e5e7eb;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(12px);
    -webkit-backdrop-filter: blur(12px);
    box-shadow: 0 -1px 2px 0 rgba(0, 0, 0, 0.05);
  }

  .footer-content {
    max-width: 28rem;
    margin: 0 auto;
    padding: 0.75rem 1rem;
    text-align: center;
    font-size: 0.75rem;
    color: #4b5563;
  }

  .progress-container {
    padding: 0;
  }

  .progress-bar {
    display: flex;
    align-items: center;
    gap: 0.5rem;
  }

  .progress-item {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    flex: 1;
  }

  .progress-item-content {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.25rem;
    flex: 1;
  }

  .progress-circle {
    height: 2rem;
    width: 2rem;
    min-width: 2rem;
    border-radius: 9999px;
    display: grid;
    place-items: center;
    font-size: 0.875rem;
    font-weight: 600;
    transition: all 0.2s ease;
  }

  .progress-circle-done {
    background: #0d9488;
    color: white;
    box-shadow: 0 4px 6px -1px rgba(20, 184, 166, 0.2);
  }

  .progress-circle-active {
    background: #111827;
    color: white;
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    transform: scale(1.1);
  }

  .progress-circle-inactive {
    background: #e5e7eb;
    color: #6b7280;
  }

  .progress-label {
    font-size: 0.75rem;
    font-weight: 500;
  }

  .progress-label-active {
    color: #111827;
  }

  .progress-label-done {
    color: #0d9488;
  }

  .progress-label-inactive {
    color: #9ca3af;
  }

  .progress-connector {
    height: 2px;
    flex: 1;
    transition: all 0.3s ease;
  }

  .progress-connector-done {
    background: #0d9488;
  }

  .progress-connector-inactive {
    background: #e5e7eb;
  }

  .section {
    padding-top: 0.5rem;
  }

  .section-header {
    margin-bottom: 1.5rem;
  }

  .section-title {
    font-size: 1.5rem;
    font-weight: 700;
    margin-bottom: 0.5rem;
    color: #111827;
  }

  .section-subtitle {
    font-size: 0.875rem;
    color: #4b5563;
    line-height: 1.5;
  }

  .section-center {
    text-align: center;
  }

  .field {
    margin-bottom: 1.25rem;
  }

  .field-label {
    display: block;
    font-size: 0.875rem;
    font-weight: 600;
    margin-bottom: 0.5rem;
    color: #374151;
  }

  .input {
    width: 100%;
    border-radius: 0.5rem;
    border: 2px solid #d1d5db;
    padding: 0.75rem 1rem;
    font-size: 0.875rem;
    background: white;
    transition: all 0.2s ease;
  }

  .input:focus {
    outline: none;
    border-color: #111827;
    box-shadow: 0 0 0 2px rgba(17, 24, 39, 0.1);
  }

  .input:hover:not(:focus) {
    border-color: #9ca3af;
  }

  .input-error {
    border-color: #fca5a5;
    background: rgba(254, 242, 242, 0.5);
  }

  .input-error:focus {
    border-color: #f87171;
    box-shadow: 0 0 0 2px rgba(248, 113, 113, 0.2);
  }

  .error-message {
    margin-top: 0.5rem;
    font-size: 0.875rem;
    color: #dc2626;
    display: flex;
    align-items: flex-start;
    gap: 0.375rem;
  }

  .error-icon {
    width: 1rem;
    height: 1rem;
    margin-top: 0.125rem;
    flex-shrink: 0;
  }

  .checkbox-container {
    margin-bottom: 1.25rem;
  }

  .checkbox-wrapper {
    display: flex;
    align-items: flex-start;
    gap: 0.75rem;
    padding: 1rem;
    border-radius: 0.5rem;
    border: 2px solid #e5e7eb;
    background: rgba(249, 250, 251, 0.5);
    transition: all 0.2s ease;
  }

  .checkbox-wrapper:hover {
    border-color: #d1d5db;
  }

  .checkbox {
    margin-top: 0.125rem;
    height: 1.25rem;
    width: 1.25rem;
    border-radius: 0.25rem;
    border: 2px solid #d1d5db;
    cursor: pointer;
  }

  .checkbox:focus {
    outline: none;
    box-shadow: 0 0 0 2px rgba(17, 24, 39, 0.2);
  }

  .checkbox-label {
    font-size: 0.875rem;
    color: #374151;
    line-height: 1.5;
    cursor: pointer;
    flex: 1;
  }

  .checkbox-link {
    text-decoration: underline;
    color: #111827;
    font-weight: 500;
  }

  .checkbox-link:hover {
    color: #374151;
  }

  .button {
    border-radius: 0.5rem;
    padding: 1rem 1.5rem;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s ease;
    border: none;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
  }

  .button-primary {
    background: #111827;
    color: white;
    box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.1);
    width: 100%;
  }

  .button-primary:hover:not(:disabled) {
    background: #1f2937;
  }

  .button-primary:active:not(:disabled) {
    transform: scale(0.98);
  }

  .button-primary:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .button-primary:disabled:hover {
    background: #111827;
  }

  .button-primary:disabled:active {
    transform: scale(1);
  }

  .button-secondary {
    background: white;
    color: #374151;
    border: 2px solid #d1d5db;
    font-weight: 600;
  }

  .button-secondary:hover {
    background: #f9fafb;
    border-color: #9ca3af;
  }

  .button-secondary:active {
    transform: scale(0.98);
  }

  .button-outline {
    background: white;
    color: #374151;
    border: 2px solid #d1d5db;
    border-style: dashed;
    font-weight: 500;
  }

  .button-outline:hover {
    background: #f9fafb;
    border-color: #9ca3af;
  }

  .button-outline:active {
    transform: scale(0.98);
  }

  .button-group {
    display: flex;
    gap: 0.75rem;
    margin-top: 2rem;
  }

  .button-group .button {
    width: auto;
  }

  .button-group .button-third {
    width: calc(33.333% - 0.5rem);
  }

  .button-group .button-two-thirds {
    width: calc(66.666% - 0.5rem);
  }

  .medication-item {
    padding: 1rem;
    border-radius: 0.5rem;
    border: 2px solid #e5e7eb;
    background: rgba(249, 250, 251, 0.5);
    margin-bottom: 1rem;
    transition: all 0.2s ease;
  }

  .medication-item:hover {
    border-color: #d1d5db;
  }

  .medication-input-group {
    display: flex;
    gap: 0.5rem;
  }

  .medication-input {
    flex: 1;
  }

  .medication-remove {
    flex-shrink: 0;
  }

  .medications-list {
    margin-bottom: 1rem;
  }

  .medications-list > * + * {
    margin-top: 1rem;
  }

  .alert {
    padding: 1rem;
    border-radius: 0.5rem;
    font-size: 0.875rem;
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .alert-error {
    border: 2px solid #fca5a5;
    background: #fef2f2;
    color: #991b1b;
  }

  .alert-warning {
    border: 2px solid #fbbf24;
    background: #fef3c7;
    color: #92400e;
  }

  .alert-icon {
    width: 1.25rem;
    height: 1.25rem;
    margin-top: 0.125rem;
    flex-shrink: 0;
  }

  .summary-card {
    margin-bottom: 1.25rem;
    border-radius: 0.75rem;
    border: 2px solid #e5e7eb;
    background: white;
    padding: 1.25rem;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    transition: box-shadow 0.2s ease;
  }

  .summary-card:hover {
    box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
  }

  .summary-card-title {
    margin-bottom: 1rem;
    font-size: 1rem;
    font-weight: 700;
    color: #111827;
    border-bottom: 1px solid #e5e7eb;
    padding-bottom: 0.5rem;
  }

  .summary-card-content {
    font-size: 0.875rem;
    color: #1f2937;
  }

  .summary-row {
    display: flex;
    justify-content: space-between;
    gap: 1rem;
    padding: 0.5rem 0;
    border-bottom: 1px solid #f3f4f6;
  }

  .summary-row:last-child {
    border-bottom: none;
  }

  .summary-row-label {
    color: #4b5563;
    font-weight: 500;
  }

  .summary-row-value {
    font-weight: 600;
    color: #111827;
    text-align: right;
    flex: 1;
  }

  .summary-list {
    margin-bottom: 0.75rem;
  }

  .summary-list > * + * {
    margin-top: 0.5rem;
  }

  .summary-list-item {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
    font-size: 0.875rem;
  }

  .summary-list-number {
    color: #0d9488;
    font-weight: 600;
    margin-top: 0.125rem;
  }

  .summary-list-text {
    color: #1f2937;
  }

  .summary-confirmations {
    margin-top: 1rem;
    padding-top: 0.75rem;
    border-top: 1px solid #e5e7eb;
    font-size: 0.75rem;
    color: #4b5563;
    background: rgba(249, 250, 251, 0.5);
    padding: 0.5rem;
    border-radius: 0.25rem;
  }

  .summary-confirmations-title {
    font-weight: 500;
    margin-bottom: 0.25rem;
  }

  .confirmation-icon {
    margin: 0 auto 1rem;
    width: 4rem;
    height: 4rem;
    background: #ccfbf1;
    border-radius: 9999px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .confirmation-icon svg {
    width: 2.5rem;
    height: 2.5rem;
    color: #0d9488;
  }

  .confirmation-card {
    border-radius: 0.75rem;
    border: 2px solid #5eead4;
    background: linear-gradient(to bottom right, #f0fdfa, #ffffff);
    padding: 1.5rem;
    box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);
    margin-bottom: 1.5rem;
  }

  .confirmation-id-label {
    font-size: 0.875rem;
    font-weight: 600;
    color: #374151;
    margin-bottom: 0.75rem;
  }

  .confirmation-id {
    font-size: 1.5rem;
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
    font-weight: 700;
    color: #0f766e;
    background: white;
    padding: 0.75rem 1rem;
    border-radius: 0.5rem;
    border: 1px solid #5eead4;
    margin-bottom: 1rem;
  }

  .confirmation-info {
    font-size: 0.875rem;
    color: #374151;
  }

  .confirmation-info > * + * {
    margin-top: 0.75rem;
  }

  .confirmation-info-item {
    display: flex;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .confirmation-info-icon {
    width: 1.25rem;
    height: 1.25rem;
    margin-top: 0.125rem;
    flex-shrink: 0;
    color: #0d9488;
  }

  .confirmation-footer {
    margin-top: 1rem;
    padding-top: 0.75rem;
    border-top: 1px solid #5eead4;
    font-size: 0.75rem;
    color: #6b7280;
  }

  .spinner {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }

  .text-success {
    color: #0d9488;
    font-weight: 600;
  }

  .text-danger {
    color: #dc2626;
  }

  .text-mono {
    font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  }

  .hidden-mobile {
    display: none;
  }

  @media (min-width: 640px) {
    .hidden-mobile {
      display: block;
    }
  }
`

// ---- Helpers ---------------------------------------------------------------

const DRAFT_KEY = "vantis_rx_v1_draft"
const DRAFT_TTL_MS = 15 * 60 * 1000 // 15 minutes

function parseGermanDate(d: string): Date | null {
    // Expect DD.MM.YYYY
    const m = d.match(/^(\d{2})\.(\d{2})\.(\d{4})$/)
    if (!m) return null
    const [_, dd, mm, yyyy] = m
    const day = Number(dd)
    const month = Number(mm) - 1 // JS months 0-11
    const year = Number(yyyy)
    const date = new Date(year, month, day)
    // Validate that the components round trip (handles 31.02.2020 etc.)
    if (
        date.getFullYear() !== year ||
        date.getMonth() !== month ||
        date.getDate() !== day
    )
        return null
    return date
}

function calcAge(dob: Date): number {
    const today = new Date()
    let age = today.getFullYear() - dob.getFullYear()
    const m = today.getMonth() - dob.getMonth()
    if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--
    return age
}

function isValidEmail(email: string): boolean {
    // Pragmatic RFC5322-ish (kept simple for mock-up)
    const re = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/i
    return re.test(email)
}

function normalizePhone(phone: string): string {
    // Entfernt Leerzeichen, Klammern, Schrägstriche und Bindestriche
    return phone.replace(/[\s()\/-]/g, "")
}

function isValidPhone(phone: string): boolean {
    // Match API pattern: starts with + or 0, then 1–14 digits, no spaces or symbols
    const trimmed = phone.trim()
    if (!trimmed) return false
    const normalized = normalizePhone(trimmed)
    const regex = /^[+0]\d{1,14}$/
    return regex.test(normalized)
}

function convertGermanDateToISO(germanDate: string): string | null {
    // Convert DD.MM.YYYY to YYYY-MM-DD
    const date = parseGermanDate(germanDate)
    if (!date) return null
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, "0")
    const day = String(date.getDate()).padStart(2, "0")
    return `${year}-${month}-${day}`
}

function convertISOToGermanDate(isoDate: string): string | null {
    // Convert YYYY-MM-DD to DD.MM.YYYY (für Date-Picker)
    if (!isoDate) return null
    const m = isoDate.match(/^(\d{4})-(\d{2})-(\d{2})$/)
    if (!m) return null
    const [, year, month, day] = m
    return `${day}.${month}.${year}`
}

function formatGermanDateLong(germanDate: string): string | null {
    // Convert DD.MM.YYYY to "DD. MMMM YYYY" (German month name)
    const date = parseGermanDate(germanDate)
    if (!date) return null
    const day = String(date.getDate()).padStart(2, "0")
    const month = new Intl.DateTimeFormat("de-DE", { month: "long" }).format(date)
    const year = date.getFullYear()
    return `${day}. ${month} ${year}`
}

function formatDobInput(raw: string): string {
    // Keep only digits and limit to 8 (DDMMYYYY), then insert dots
    const digits = raw.replace(/\D/g, "").slice(0, 8)
    if (digits.length > 4) {
        return `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`
    }
    if (digits.length > 2) {
        return `${digits.slice(0, 2)}.${digits.slice(2)}`
    }
    return digits
}

function formatDobWithCaret(raw: string, caretPos: number, prev: string = "") {
    // Improved formatter that follows these rules:
    // 1) typing two digits -> immediately show `DD.` and place caret after dot
    // 2) typing a dot where one already exists is ignored
    // 3) typing `1.` -> becomes `01.` and caret after dot
    const onlyDigits = (s: string) => s.replace(/\D/g, "").slice(0, 8)
    const digits = onlyDigits(raw)
    const prevDigits = onlyDigits(prev)

    const before = raw.slice(0, caretPos)
    const digitsBefore = (before.match(/\d/g) || []).length

    // Detect if user explicitly inserted a dot (separator count increased)
    const sepCount = (s: string) => (s.match(/\./g) || []).length
    const insertedSep = sepCount(raw) > sepCount(prev)

    // Build formatted
    const d1 = digits.slice(0, 2)
    const d2 = digits.slice(2, 4)
    const d3 = digits.slice(4, 8)

    let formatted = ""
    if (digits.length === 0) {
        formatted = ""
    } else if (digits.length <= 2) {
        // If user typed a separator after 1 digit, pad to two digits.
        if (insertedSep && digits.length === 1) {
            formatted = `${d1.padStart(2, "0")}.`
        } else {
            formatted = d1
            if (digits.length === 2) formatted += '.'
        }
    } else if (digits.length <= 4) {
        formatted = `${d1.padStart(2, "0")}.${d2}`
        if (digits.length === 4) formatted += '.'
        // If the user inserted a separator after a single-digit month (e.g. raw `01.7.`),
        // produce `01.07.` and place caret after the dot.
        if (insertedSep && digits.length === 3) {
            formatted = `${d1.padStart(2, "0")}.${d2.padStart(2, "0")}.`
            return { value: formatted, caret: formatted.length }
        }
    } else {
        formatted = `${d1.padStart(2, "0")}.${d2.padStart(2, "0")}.${d3}`
    }

    // If user tried to insert an extra dot where formatted already has one, ignore
    if (insertedSep) {
        // If raw has consecutive dots or raw length increased but digits unchanged,
        // and formatted equals prev, keep prev to avoid duplicate separators.
        if (formatted === prev) {
            return { value: prev, caret: caretPos }
        }
    }

    // Compute caret: place after the digit count plus dots before that position
    let newCaret = digitsBefore
    if (digitsBefore >= 2) newCaret += 1 // dot after day
    if (digitsBefore >= 4) newCaret += 1 // dot after month

    // Special: if user inserted a separator after <=2 digits (e.g. typed `1.`),
    // move caret after the dot (position 3)
    if (insertedSep && digitsBefore <= 2) newCaret = Math.min(3, formatted.length)

    // Ensure caret inside bounds
    if (newCaret > formatted.length) newCaret = formatted.length
    if (newCaret < 0) newCaret = 0

    return { value: formatted, caret: newCaret }
}

// ---- Types ----------------------------------------------------------------

type Medication = { id: string; name: string }

type FormState = {
    practiceId: string
    practiceDisplay: string
    firstName: string
    lastName: string
    dob: string // DD.MM.YYYY
    email: string
    phone: string
    consent: boolean
    medications: Medication[]
    samePackAndDose: boolean // global confirmations for all meds
    noNewSymptoms: boolean
}

const DEFAULT_STATE: FormState = {
    practiceId: "",
    practiceDisplay: "",
    firstName: "",
    lastName: "",
    dob: "",
    email: "",
    phone: "",
    consent: false,
    medications: [{ id: crypto.randomUUID(), name: "" }],
    samePackAndDose: false,
    noNewSymptoms: false,
}

// ---- Component -------------------------------------------------------------

export default function VantisFolgerezeptMock() {
    const [step, setStep] = useState<1 | 2 | 3 | 4>(1)
    const [submitting, setSubmitting] = useState(false)
    const [apiResponse, setApiResponse] = useState<any>(null)
    const [apiError, setApiError] = useState<string | null>(null)
    const [state, setState] = useState<FormState>(() => {
        // Restore draft if fresh
        try {
            const raw = localStorage.getItem(DRAFT_KEY)
            if (raw) {
                const parsed = JSON.parse(raw)
                if (Date.now() - parsed.ts < DRAFT_TTL_MS && parsed.data) {
                    return parsed.data as FormState
                }
            }
        } catch {}
        return DEFAULT_STATE
    })

    const [touched, setTouched] = useState<Record<string, boolean>>({})
    const [attemptedSubmit, setAttemptedSubmit] = useState(false)
    const [mock, setMock] = useState(false)

    // Pull practice_id from URL on mount
    useEffect(() => {
        const sp = new URLSearchParams(window.location.search)
        const pid = sp.get("practice_id") || ""
        const pDisplay = sp.get("practice_display") || ""
        const mockFlag = sp.get("mock") === "1"

        setState((s) => ({
            ...s,
            practiceId: s.practiceId || pid,
            practiceDisplay: s.practiceDisplay || pDisplay,
        }))

        if (mockFlag) setMock(true)
    }, [])

    // Persist draft
    useEffect(() => {
        try {
            localStorage.setItem(
                DRAFT_KEY,
                JSON.stringify({ ts: Date.now(), data: state })
            )
        } catch {}
    }, [state])

    // --- Validation -----------------------------------------------------------
    const errors = useMemo(() => {
        const e: Record<string, string | null> = {}

        // Step 1 validations
        if (!state.firstName.trim())
            e.firstName = "Bitte füllen Sie dieses Pflichtfeld aus."
        if (!state.lastName.trim())
            e.lastName = "Bitte füllen Sie dieses Pflichtfeld aus."

        if (!state.dob.trim()) {
            e.dob = "Bitte geben Sie ein gültiges Datum ein."
        } else {
            const date = parseGermanDate(state.dob.trim())
            if (!date) e.dob = "Bitte geben Sie ein gültiges Datum ein."
            else {
                const age = calcAge(date)
                if (date.getTime() >= Date.now())
                    e.dob = "Bitte geben Sie ein gültiges Datum ein."
                else if (age < 18 || age > 120)
                    e.dob = "Das Mindestalter ist 18 Jahre."
            }
        }

        if (!state.email.trim() || !isValidEmail(state.email.trim())) {
            e.email = "Bitte geben Sie eine gültige E Mail Adresse ein."
        }

        if (!state.phone.trim() || !isValidPhone(state.phone.trim())) {
            e.phone = "Bitte geben Sie eine gültige Telefonnummer ein."
        }

        if (!state.consent)
            e.consent = "Bitte stimmen Sie der Datenverarbeitung zu."

        // Step 2 validations
        const medNamesEmpty = state.medications.some((m) => !m.name.trim())
        if (medNamesEmpty)
            e.medications = "Bitte geben Sie den Medikamentennamen ein."
        if (!state.samePackAndDose || !state.noNewSymptoms) {
            e.medConfirm =
                "Online sind nur Folgerezepte möglich. Bei Änderungen oder Auffälligkeiten bitte einen Termin vereinbaren."
        }

        return e
    }, [state])

    const step1Valid = useMemo(() => {
        return (
            !errors.firstName &&
            !errors.lastName &&
            !errors.dob &&
            !errors.email &&
            !errors.phone &&
            !errors.consent
        )
    }, [errors])

    const step2Valid = useMemo(() => {
        return !errors.medications && !errors.medConfirm
    }, [errors])

    // --- Navigation helpers ---------------------------------------------------
    function next() {
        if (step === 1) {
            if (!step1Valid) {
                setAttemptedSubmit(true)
                // Mark all step 1 fields as touched
                setTouched((t) => ({
                    ...t,
                    firstName: true,
                    lastName: true,
                    dob: true,
                    email: true,
                    phone: true,
                    consent: true,
                }))
                return
            }
            setAttemptedSubmit(false)
        }
        if (step === 2) {
            if (!step2Valid) {
                setAttemptedSubmit(true)
                // Mark all step 2 fields as touched
                setTouched((t) => ({
                    ...t,
                    medications: true,
                    samePackAndDose: true,
                    noNewSymptoms: true,
                }))
                return
            }
            setAttemptedSubmit(false)
        }
        setStep((s) => Math.min(4, (s + 1) as any))
        setAttemptedSubmit(false)
    }
    function back() {
        setStep((s) => Math.max(1, (s - 1) as any))
    }

    function markTouched(field: string) {
        setTouched((t) => ({ ...t, [field]: true }))
    }

    // --- API submit (mock) ----------------------------------------------------
    async function handleSubmit() {
        setSubmitting(true)
        setApiError(null)
        try {
            if (mock) {
                await new Promise((r) => setTimeout(r, 400))
                const mockResponse = { request_id: `REQ-${Date.now()}` }
                setApiResponse(mockResponse)
                setStep(4)
                localStorage.removeItem(DRAFT_KEY)
                return
            }
            // Compose payload according to API spec (task-api.yaml)
            const dateOfBirth = convertGermanDateToISO(state.dob.trim())
            if (!dateOfBirth) {
                throw new Error("Invalid date format")
            }

            const normalizedPhone = normalizePhone(state.phone.trim())

            const payload = {
                patient: {
                    first_name: state.firstName.trim(),
                    last_name: state.lastName.trim(),
                    date_of_birth: dateOfBirth,
                    email: state.email.trim(),
                    phone: normalizedPhone,
                },
                medications: state.medications
                    .map((m) => m.name.trim().slice(0, 140))
                    .filter((name) => name.length > 0),
                consent: {
                    data_privacy_given: state.consent,
                },
                medication_flags: {
                    same_dosage: state.samePackAndDose,
                    no_new_symptoms: state.noNewSymptoms,
                },
            }

            // Build endpoint from practiceId subdomain (e.g. https://demo.vantis-praxis.de/v1)
            const practiceId = state.practiceId.trim()
            if (!practiceId) {
                throw new Error("Missing practice_id")
            }
            const ENDPOINT = `https://${practiceId}.vantis-praxis.de/v1`
            const PATH =
                "/practices/" +
                encodeURIComponent(practiceId) +
                "/task/prescription-requests"
            const FULL_URL = `${ENDPOINT}${PATH}`
            let res: Response
            try {
                res = await fetch(FULL_URL, {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json",
                    },
                    body: JSON.stringify(payload),
                })
            } catch (fetchErr: any) {
                // Network error, DNS error, or endpoint does not exist
                setApiError(
                    "Die Praxis konnte nicht gefunden werden. Bitte überprüfen Sie die Praxis-ID oder versuchen Sie es später erneut."
                )
                setSubmitting(false)
                return
            }

            if (!res.ok) throw new Error("non-2xx")
            // Try to get response as text first, then parse
            const text = await res.text().catch(() => "")
            let data: any = {}
            try {
                // Try parsing as JSON
                data = JSON.parse(text)
            } catch {
                // If parsing fails, the response might be a string containing escaped JSON
                // Store it as-is and let ConfirmationStep handle the parsing
                data = text
            }
            setApiResponse(data)
            setStep(4)
            // Clear draft on success
            localStorage.removeItem(DRAFT_KEY)
        } catch (err) {
            setApiError(
                "Die Übermittlung ist fehlgeschlagen. Bitte versuchen Sie es erneut."
            )
        } finally {
            setSubmitting(false)
        }
    }

    // --- Render ---------------------------------------------------------------
    return (
        <>
            <style>{styles}</style>
            <div className="app-container">
                {/* Site frame placeholder: header/footer would be inherited on vantis-praxis.de */}
                <header className="header">
                    <div className="header-content">
                        <div className="header-top">
                            <div className="header-title">
                                Folgerezept anfragen
                            </div>
                        </div>
                        <Progress step={step} />
                    </div>
                </header>

                <main className="main">
                    {step === 1 && (
                        <Step1
                            state={state}
                            setState={setState}
                            errors={errors}
                            touched={touched}
                            attemptedSubmit={attemptedSubmit}
                            onNext={next}
                            onMarkTouched={markTouched}
                        />
                    )}

                    {step === 2 && (
                        <Step2
                            state={state}
                            setState={setState}
                            errors={errors}
                            touched={touched}
                            attemptedSubmit={attemptedSubmit}
                            onNext={next}
                            onBack={back}
                            onMarkTouched={markTouched}
                        />
                    )}

                    {step === 3 && (
                        <ReviewStep
                            state={state}
                            onBack={back}
                            onSubmit={handleSubmit}
                            submitting={submitting}
                        />
                    )}

                    {step === 4 && (
                        <ConfirmationStep apiResponse={apiResponse} />
                    )}

                    {apiError && (
                        <div
                            role="alert"
                            aria-live="assertive"
                            className="alert alert-error"
                        >
                            <svg
                                className="alert-icon"
                                fill="currentColor"
                                viewBox="0 0 20 20"
                            >
                                <path
                                    fillRule="evenodd"
                                    d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z"
                                    clipRule="evenodd"
                                />
                            </svg>
                            <span>{apiError}</span>
                        </div>
                    )}
                </main>

                <footer className="footer">
                    <div className="footer-content">
                        Datenschutzhinweise & Einwilligung gelten für diesen
                        Service.
                    </div>
                </footer>
            </div>
        </>
    )
}

// ---- Subcomponents ---------------------------------------------------------

function Progress({ step }: { step: number }) {
    const items = ["Patient", "Medikamente", "Prüfen", "Fertig"]
    return (
        <div className="progress-container">
            <div className="progress-bar">
                {items.map((label, i) => {
                    const idx = i + 1
                    const active = step === idx
                    const done = step > idx
                    return (
                        <div key={label} className="progress-item">
                            <div className="progress-item-content">
                                <div
                                    className={`progress-circle ${
                                        done
                                            ? "progress-circle-done"
                                            : active
                                              ? "progress-circle-active"
                                              : "progress-circle-inactive"
                                    }`}
                                >
                                    {done ? (
                                        <svg
                                            width="16"
                                            height="16"
                                            fill="currentColor"
                                            viewBox="0 0 20 20"
                                        >
                                            <path
                                                fillRule="evenodd"
                                                d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z"
                                                clipRule="evenodd"
                                            />
                                        </svg>
                                    ) : (
                                        idx
                                    )}
                                </div>
                                <span
                                    className={`progress-label hidden-mobile ${
                                        active
                                            ? "progress-label-active"
                                            : done
                                              ? "progress-label-done"
                                              : "progress-label-inactive"
                                    }`}
                                >
                                    {label}
                                </span>
                            </div>
                            {i < items.length - 1 && (
                                <div
                                    className={`progress-connector ${
                                        done
                                            ? "progress-connector-done"
                                            : "progress-connector-inactive"
                                    }`}
                                />
                            )}
                        </div>
                    )
                })}
            </div>
        </div>
    )
}

function Field({
    id,
    label,
    children,
    error,
    showError,
}: {
    id: string
    label: string
    children: React.ReactNode
    error?: string | null
    showError?: boolean
}) {
    const describedBy = error && showError ? `${id}-err` : undefined
    const shouldShowError = showError && error
    return (
        <div className="field">
            <label htmlFor={id} className="field-label">
                {label}
            </label>
            {children}
            {shouldShowError && (
                <p id={describedBy} role="alert" className="error-message">
                    <svg
                        className="error-icon"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                    >
                        <path
                            fillRule="evenodd"
                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                            clipRule="evenodd"
                        />
                    </svg>
                    <span>{error}</span>
                </p>
            )}
        </div>
    )
}

function Step1({
    state,
    setState,
    errors,
    touched,
    attemptedSubmit,
    onNext,
    onMarkTouched,
}: {
    state: FormState
    setState: React.Dispatch<React.SetStateAction<FormState>>
    errors: Record<string, string | null>
    touched: Record<string, boolean>
    attemptedSubmit: boolean
    onNext: () => void
    onMarkTouched: (field: string) => void
}) {
    const showError = (field: string) => touched[field] || attemptedSubmit
    const dobRef = React.useRef<HTMLInputElement | null>(null)

    const step1ValidLocal =
        !errors.firstName &&
        !errors.lastName &&
        !errors.dob &&
        !errors.email &&
        !errors.phone &&
        !errors.consent


    return (
        <section className="section">
            <div className="section-header">
                <h1 className="section-title">Ihre Angaben</h1>
                <p className="section-subtitle">
                    Folgerezepte sind nur für Bestandspatientinnen und
                    -patienten online möglich. Alle Felder sind Pflicht.
                </p>
            </div>

            <Field
                id="firstName"
                label="Vorname"
                error={errors.firstName}
                showError={showError("firstName")}
            >
                <input
                    id="firstName"
                    aria-invalid={!!errors.firstName && showError("firstName")}
                    aria-describedby={
                        errors.firstName && showError("firstName")
                            ? "firstName-err"
                            : undefined
                    }
                    className={`input ${errors.firstName && showError("firstName") ? "input-error" : ""}`}
                    value={state.firstName}
                    onChange={(e) => {
                        setState((s) => ({ ...s, firstName: e.target.value }))
                        onMarkTouched("firstName")
                    }}
                    onBlur={() => onMarkTouched("firstName")}
                    autoComplete="given-name"
                    inputMode="text"
                />
            </Field>

            <Field
                id="lastName"
                label="Nachname"
                error={errors.lastName}
                showError={showError("lastName")}
            >
                <input
                    id="lastName"
                    aria-invalid={!!errors.lastName && showError("lastName")}
                    aria-describedby={
                        errors.lastName && showError("lastName")
                            ? "lastName-err"
                            : undefined
                    }
                    className={`input ${errors.lastName && showError("lastName") ? "input-error" : ""}`}
                    value={state.lastName}
                    onChange={(e) => {
                        setState((s) => ({ ...s, lastName: e.target.value }))
                        onMarkTouched("lastName")
                    }}
                    onBlur={() => onMarkTouched("lastName")}
                    autoComplete="family-name"
                    inputMode="text"
                />
            </Field>

            <Field
                id="dob"
                label="Geburtsdatum (TT.MM.JJJJ)"
                error={errors.dob}
                showError={showError("dob")}
            >
                    <input
                        id="dob"
                        ref={dobRef}
                        type="text"
                        lang="de-DE"
                        placeholder="TT.MM.JJJJ"
                        aria-invalid={!!errors.dob && showError("dob")}
                        aria-describedby={
                            errors.dob && showError("dob") ? "dob-err" : undefined
                        }
                        className={`input ${
                            errors.dob && showError("dob") ? "input-error" : ""
                        }`}
                        value={state.dob}
                        onChange={(e) => {
                            const input = e.target as HTMLInputElement
                            const sel = input.selectionStart || 0
                            const prev = state.dob || ""
                            const { value, caret } = formatDobWithCaret(input.value, sel, prev)
                            setState((s) => ({ ...s, dob: value }))
                            onMarkTouched("dob")
                            // Restore caret after state update
                            requestAnimationFrame(() => {
                                const node = dobRef.current
                                if (node) node.setSelectionRange(caret, caret)
                            })
                        }}
                        onKeyDown={(e) => {
                            // Allow Backspace to remove a dot when caret is immediately after it.
                            if (e.key === "Backspace") {
                                const node = dobRef.current
                                if (!node) return
                                const sel = node.selectionStart || 0
                                const val = state.dob || ""
                                // If caret is after a dot, remove that dot (allow deletion)
                                if (sel > 0 && val[sel - 1] === ".") {
                                    e.preventDefault()
                                    const newVal = val.slice(0, sel - 1) + val.slice(sel)
                                    setState((s) => ({ ...s, dob: newVal }))
                                    requestAnimationFrame(() => {
                                        const n = dobRef.current
                                        if (n) {
                                            const pos = Math.max(0, sel - 1)
                                            n.setSelectionRange(pos, pos)
                                        }
                                    })
                                }
                            }
                        }}
                        onBlur={() => {
                            const raw = dobRef.current ? dobRef.current.value : state.dob
                            const segments = (raw || "").split(/\D+/).filter(Boolean)
                            if (segments.length >= 3) {
                                const day = segments[0].padStart(2, "0").slice(0, 2)
                                const month = segments[1].padStart(2, "0").slice(0, 2)
                                const year = segments[2].slice(0, 4)
                                setState((s) => ({ ...s, dob: `${day}.${month}.${year}` }))
                            } else {
                                const digits = (raw || "").replace(/\D/g, "")
                                if (digits.length === 8) {
                                    const formatted = `${digits.slice(0, 2)}.${digits.slice(2, 4)}.${digits.slice(4)}`
                                    setState((s) => ({ ...s, dob: formatted }))
                                } else if (segments.length === 2) {
                                    const day = segments[0].padStart(2, "0").slice(0, 2)
                                    const month = segments[1].padStart(2, "0").slice(0, 2)
                                    setState((s) => ({ ...s, dob: `${day}.${month}` }))
                                }
                            }
                            onMarkTouched("dob")
                        }}
                    />
            </Field>

            <Field
                id="email"
                label="E Mail"
                error={errors.email}
                showError={showError("email")}
            >
                <input
                    id="email"
                    aria-invalid={!!errors.email && showError("email")}
                    aria-describedby={
                        errors.email && showError("email")
                            ? "email-err"
                            : undefined
                    }
                    className={`input ${errors.email && showError("email") ? "input-error" : ""}`}
                    value={state.email}
                    onChange={(e) => {
                        setState((s) => ({ ...s, email: e.target.value }))
                        onMarkTouched("email")
                    }}
                    onBlur={() => onMarkTouched("email")}
                    autoComplete="email"
                    inputMode="email"
                />
            </Field>

            <Field
                id="phone"
                label="(Mobil-)Telefon"
                error={errors.phone}
                showError={showError("phone")}
            >
                <input
                    id="phone"
                    aria-invalid={!!errors.phone && showError("phone")}
                    aria-describedby={
                        errors.phone && showError("phone")
                            ? "phone-err"
                            : undefined
                    }
                    className={`input ${errors.phone && showError("phone") ? "input-error" : ""}`}
                    value={state.phone}
                    onChange={(e) => {
                        setState((s) => ({ ...s, phone: e.target.value }))
                        onMarkTouched("phone")
                    }}
                    onBlur={() => onMarkTouched("phone")}
                    placeholder="z.B. 0170 1234567"
                    autoComplete="tel"
                    inputMode="tel"
                />
            </Field>

            <div className="checkbox-container">
                <div className="checkbox-wrapper">
                    <input
                        id="consent"
                        type="checkbox"
                        className="checkbox"
                        checked={state.consent}
                        onChange={(e) => {
                            setState((s) => ({
                                ...s,
                                consent: e.target.checked,
                            }))
                            onMarkTouched("consent")
                        }}
                        onBlur={() => onMarkTouched("consent")}
                        aria-invalid={!!errors.consent && showError("consent")}
                        aria-describedby={
                            errors.consent && showError("consent")
                                ? "consent-err"
                                : undefined
                        }
                    />
                    <label htmlFor="consent" className="checkbox-label">
                        Ich willige in die Verarbeitung meiner Angaben gemäß{" "}
                        <a
                            className="checkbox-link"
                            href="https://www.vantis-health.com/de/datenschutz/"
                            onClick={(e) => e.preventDefault()}
                        >
                            Datenschutzhinweisen
                        </a>{" "}
                        ein.
                    </label>
                </div>
                {errors.consent && showError("consent") && (
                    <p id="consent-err" role="alert" className="error-message">
                        <svg
                            className="error-icon"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                        >
                            <path
                                fillRule="evenodd"
                                d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                            />
                        </svg>
                        <span>{errors.consent}</span>
                    </p>
                )}
            </div>

            <div>
                <button
                    onClick={onNext}
                    disabled={!step1ValidLocal}
                    className="button button-primary"
                >
                    Weiter
                </button>
            </div>
        </section>
    )
}

function Step2({
    state,
    setState,
    errors,
    touched,
    attemptedSubmit,
    onNext,
    onBack,
    onMarkTouched,
}: {
    state: FormState
    setState: React.Dispatch<React.SetStateAction<FormState>>
    errors: Record<string, string | null>
    touched: Record<string, boolean>
    attemptedSubmit: boolean
    onNext: () => void
    onBack: () => void
    onMarkTouched: (field: string) => void
}) {
    const showError = (field: string) => touched[field] || attemptedSubmit

    function updateMed(id: string, name: string) {
        setState((s) => ({
            ...s,
            medications: s.medications.map((m) =>
                m.id === id ? { ...m, name } : m
            ),
        }))
        onMarkTouched("medications")
    }
    function addMed() {
        setState((s) => ({
            ...s,
            medications: [
                ...s.medications,
                { id: crypto.randomUUID(), name: "" },
            ],
        }))
    }
    function removeMed(id: string) {
        setState((s) => ({
            ...s,
            medications:
                s.medications.length > 1
                    ? s.medications.filter((m) => m.id !== id)
                    : s.medications,
        }))
    }

    const medsEmpty = state.medications.some((m) => !m.name.trim())
    const canProceed =
        !medsEmpty && state.samePackAndDose && state.noNewSymptoms

    return (
        <section className="section">
            <div className="section-header">
                <h2 className="section-title">Angeforderte Medikamente</h2>
                <p className="section-subtitle">
                    Bitte tragen Sie die Bezeichnung der Dauermedikation ein.
                    Online sind nur Folgerezepte möglich. Vereinbaren Sie bei
                    Änderungen bzw. neuen Symptomen bitte einen Termin.
                </p>
            </div>

            <div className="medications-list">
                {state.medications.map((m, idx) => {
                    const hasError =
                        !m.name.trim() &&
                        errors.medications &&
                        showError("medications")
                    return (
                        <div key={m.id} className="medication-item">
                            <label
                                htmlFor={`med-${m.id}`}
                                className="field-label"
                            >
                                Medikament {idx + 1}
                            </label>
                            <div className="medication-input-group">
                                <input
                                    id={`med-${m.id}`}
                                    className={`input medication-input ${hasError ? "input-error" : ""}`}
                                    value={m.name}
                                    onChange={(e) =>
                                        updateMed(m.id, e.target.value)
                                    }
                                    onBlur={() => onMarkTouched("medications")}
                                    aria-invalid={hasError}
                                    aria-describedby={
                                        hasError ? `med-${m.id}-err` : undefined
                                    }
                                    placeholder="z. B. Metformin 500mg"
                                />
                                {state.medications.length > 1 && (
                                    <button
                                        onClick={() => removeMed(m.id)}
                                        className="button button-secondary medication-remove"
                                    >
                                        Entfernen
                                    </button>
                                )}
                            </div>
                            {hasError && (
                                <p
                                    id={`med-${m.id}-err`}
                                    role="alert"
                                    className="error-message"
                                >
                                    <svg
                                        className="error-icon"
                                        fill="currentColor"
                                        viewBox="0 0 20 20"
                                    >
                                        <path
                                            fillRule="evenodd"
                                            d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z"
                                            clipRule="evenodd"
                                        />
                                    </svg>
                                    <span>{errors.medications}</span>
                                </p>
                            )}
                        </div>
                    )
                })}
            </div>

            <div style={{ marginBottom: "1.5rem" }}>
                <button
                    onClick={addMed}
                    className="button button-outline"
                    style={{ width: "100%" }}
                >
                    + Medikament hinzufügen
                </button>
            </div>

            <div style={{ marginBottom: "1rem" }}>
                <div className="checkbox-wrapper">
                    <input
                        id="samePackAndDose"
                        type="checkbox"
                        className="checkbox"
                        checked={state.samePackAndDose}
                        onChange={(e) => {
                            setState((s) => ({
                                ...s,
                                samePackAndDose: e.target.checked,
                            }))
                            onMarkTouched("samePackAndDose")
                        }}
                        onBlur={() => onMarkTouched("samePackAndDose")}
                    />
                    <label htmlFor="samePackAndDose" className="checkbox-label">
                        Packungsgröße/Dosierung wie letztes Mal
                    </label>
                </div>
                <div className="checkbox-wrapper">
                    <input
                        id="noNewSymptoms"
                        type="checkbox"
                        className="checkbox"
                        checked={state.noNewSymptoms}
                        onChange={(e) => {
                            setState((s) => ({
                                ...s,
                                noNewSymptoms: e.target.checked,
                            }))
                            onMarkTouched("noNewSymptoms")
                        }}
                        onBlur={() => onMarkTouched("noNewSymptoms")}
                    />
                    <label htmlFor="noNewSymptoms" className="checkbox-label">
                        Keine neuen Symptome/Beschwerden
                    </label>
                </div>
            </div>
            {!canProceed &&
                (medsEmpty || !state.samePackAndDose || !state.noNewSymptoms) &&
                showError("medConfirm") && (
                    <div role="alert" className="alert alert-warning">
                        <svg
                            className="alert-icon"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                        >
                            <path
                                fillRule="evenodd"
                                d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z"
                                clipRule="evenodd"
                            />
                        </svg>
                        <span>
                            Online sind nur Folgerezepte möglich. Bei Änderungen
                            oder Auffälligkeiten bitte einen Termin vereinbaren.
                        </span>
                    </div>
                )}

            <div className="button-group">
                <button
                    onClick={onBack}
                    className="button button-secondary button-third"
                >
                    Zurück
                </button>
                <button
                    onClick={onNext}
                    disabled={!canProceed}
                    className="button button-primary button-two-thirds"
                >
                    Weiter
                </button>
            </div>
        </section>
    )
}

function ReviewStep({
    state,
    onBack,
    onSubmit,
    submitting,
}: {
    state: FormState
    onBack: () => void
    onSubmit: () => void
    submitting: boolean
}) {
    return (
        <section className="section">
            <div className="section-header">
                <h2 className="section-title">Prüfen & Bestätigen</h2>
                <p className="section-subtitle">
                    Bitte überprüfen Sie Ihre Angaben, bevor Sie die Anfrage
                    absenden.
                </p>
            </div>

            <SummaryCard title="Ihre Angaben">
                <div
                    style={{
                        display: "flex",
                        flexDirection: "column",
                        gap: "0.5rem",
                    }}
                >
                    <SummaryRow label="Vorname" value={state.firstName} />
                    <SummaryRow label="Nachname" value={state.lastName} />
                    <SummaryRow
                        label="Geburtsdatum"
                        value={formatGermanDateLong(state.dob) || state.dob || "—"}
                    />
                    <SummaryRow label="E Mail" value={state.email} />
                    <SummaryRow label="(Mobil-)Telefon" value={normalizePhone(state.phone)} />
                    <SummaryRow
                        label="Datenschutzeinwilligung"
                        value={
                            <span
                                className={
                                    state.consent
                                        ? "text-success"
                                        : "text-danger"
                                }
                            >
                                {state.consent ? "✓ erteilt" : "nicht erteilt"}
                            </span>
                        }
                    />
                    <SummaryRow
                        label="Praxis"
                        value={state.practiceDisplay || "—"}
                    />
                </div>
            </SummaryCard>

            <SummaryCard title="Angeforderte Medikamente">
                <ul className="summary-list">
                    {state.medications.map((m, idx) => (
                        <li key={m.id} className="summary-list-item">
                            <span className="summary-list-number">
                                {idx + 1}.
                            </span>
                            <span className="summary-list-text">
                                {m.name || "—"}
                            </span>
                        </li>
                    ))}
                </ul>
                <div className="summary-confirmations">
                    <p className="summary-confirmations-title">
                        Bestätigungen:
                    </p>
                    <p>✓ Packungsgröße/Dosierung wie letztes Mal</p>
                    <p>✓ Keine neuen Symptome/Beschwerden</p>
                </div>
            </SummaryCard>

            <div className="button-group">
                <button
                    onClick={onBack}
                    className="button button-secondary button-third"
                >
                    Bearbeiten
                </button>
                <button
                    onClick={onSubmit}
                    disabled={submitting}
                    className="button button-primary button-two-thirds"
                >
                    {submitting ? (
                        <>
                            <svg
                                className="spinner"
                                width="16"
                                height="16"
                                xmlns="http://www.w3.org/2000/svg"
                                fill="none"
                                viewBox="0 0 24 24"
                            >
                                <circle
                                    cx="12"
                                    cy="12"
                                    r="10"
                                    stroke="currentColor"
                                    strokeWidth="4"
                                    opacity="0.25"
                                ></circle>
                                <path
                                    fill="currentColor"
                                    d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                                    opacity="0.75"
                                ></path>
                            </svg>
                            <span>Wird gesendet…</span>
                        </>
                    ) : (
                        "Jetzt senden"
                    )}
                </button>
            </div>
        </section>
    )
}

function ConfirmationStep({ apiResponse }: { apiResponse: any }) {
    // Parse and format the response, handling escaped JSON strings
    const formatResponse = (response: any): string => {
        if (!response) return "—"

        try {
            let parsed: any = response

            // If it's a string, try to parse it as JSON
            if (typeof response === "string") {
                let cleaned = response

                // First, handle HTML entities if present
                cleaned = cleaned
                    .replace(/&quot;/g, '"')
                    .replace(/&amp;/g, "&")
                    .replace(/&lt;/g, "<")
                    .replace(/&gt;/g, ">")

                // Try to parse as JSON
                try {
                    parsed = JSON.parse(cleaned)
                    // If the parsed result is still a string (double-encoded), parse again
                    if (typeof parsed === "string") {
                        try {
                            parsed = JSON.parse(parsed)
                        } catch {
                            // If second parse fails, the first parse result might be correct
                            // Try to see if it's a valid JSON string representation
                            const trimmed = parsed.trim()
                            if (
                                trimmed.startsWith("{") ||
                                trimmed.startsWith("[")
                            ) {
                                try {
                                    parsed = JSON.parse(trimmed)
                                } catch {
                                    // Keep the first parse result
                                }
                            }
                        }
                    }
                } catch (parseError) {
                    // If JSON.parse fails, the string might contain escaped JSON
                    // Try to unescape common escape sequences and parse again
                    try {
                        // Handle escaped newlines and quotes that might be in the string
                        const unescaped = cleaned
                            .replace(/\\n/g, "\n")
                            .replace(/\\"/g, '"')
                            .replace(/\\\\/g, "\\")
                        parsed = JSON.parse(unescaped)
                    } catch {
                        // If all parsing attempts fail, return the cleaned string as-is
                        return cleaned
                    }
                }
            } else if (typeof response === "object") {
                // If it's already an object, use it directly
                parsed = response
            }

            // Format the parsed object as pretty JSON
            return JSON.stringify(parsed, null, 2)
        } catch (err) {
            // Fallback: try to stringify as-is
            try {
                return JSON.stringify(response, null, 2)
            } catch {
                return String(response)
            }
        }
    }

    const formattedResponse = formatResponse(apiResponse)

    return (
        <section className="section">
            <div className="section-header section-center">
                <div className="confirmation-icon">
                    <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                        />
                    </svg>
                </div>
                <h2 className="section-title">Ihre Anfrage wurde erfasst</h2>
                <p className="section-subtitle">
                    Vielen Dank für Ihre Anfrage!
                    
                    Wir prüfen die Anfrage am nächsten Arbeitstag. Bei Rückfragen melden wir uns per E-Mail oder Telefon. Genehmigte Rezepte können in der Regel am nächsten Arbeitstag ab 12:00 Uhr abgeholt werden. Bitte bringen Sie Ihre Versicherungskarte mit. Nähere Informationen finden Sie in der Bestätigungs-E-Mail.
                    
                    Sie können dieses Fenster nun schließen. Wir wünschen einen schönen Tag.
                </p>
            </div>
            
        </section>
    )
}

function SummaryCard({
    title,
    children,
}: {
    title: string
    children: React.ReactNode
}) {
    return (
        <div className="summary-card">
            <div className="summary-card-title">{title}</div>
            <div className="summary-card-content">{children}</div>
        </div>
    )
}

function SummaryRow({
    label,
    value,
}: {
    label: string
    value: React.ReactNode
}) {
    return (
        <div className="summary-row">
            <div className="summary-row-label">{label}</div>
            <div className="summary-row-value">{value}</div>
        </div>
    )
}
