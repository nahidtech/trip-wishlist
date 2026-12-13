import { useLanguage } from '../lib/i18n.jsx';
import React, { useState } from 'react';
import Icon from './Icon.jsx';
import { isConfigured, supabase } from '../lib/supabase.js';

const INITIAL_FORM = {
  requester_name: '',
  department: '',
  phone: '',
  item_name: '',
  quantity: '1',
  estimated_budget: '',
  priority: 'normal',
  notes: '',
};

function validate(form) {
  const errors = {};
  if (form.requester_name.trim().length < 2) {
    errors.requester_name = "Please enter your name (at least 2 characters).";
  }
  if (!form.item_name.trim()) {
    errors.item_name = "Please enter the item you need.";
  }
  const quantity = Number(form.quantity);
  if (!Number.isInteger(quantity) || quantity < 1 || quantity > 50) {
    errors.quantity = "Quantity must be between 1 and 50.";
  }
  if (
    form.estimated_budget !== '' &&
    (!Number.isFinite(Number(form.estimated_budget)) ||
      Number(form.estimated_budget) < 0 ||
      Number(form.estimated_budget) > 999999999)
  ) {
    errors.estimated_budget = "Enter a valid budget amount.";
  }
  if (form.phone && !/^[+\d\s()\-]{7,35}$/.test(form.phone.trim())) {
    errors.phone = "Enter a valid contact number.";
  }
  return errors;
}

export default function RequestForm() {
  const { t, language, setLanguage } = useLanguage();
  const [form, setForm] = useState(INITIAL_FORM);
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState(null);

  function onFieldChange(event) {
    const { name, value } = event.target;
    setForm((previous) => ({ ...previous, [name]: value }));
    if (errors[name]) {
      setErrors((previous) => ({ ...previous, [name]: undefined }));
    }
    if (notice) setNotice(null);
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setNotice(null);
    const nextErrors = validate(form);
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!supabase) {
      setNotice({
        type: 'error',
        text: 'Database connection is not configured yet. Add your Supabase settings to .env.',
      });
      return;
    }

    setSubmitting(true);
    const payload = {
      requester_name: form.requester_name.trim(),
      department: form.department.trim() || null,
      phone: form.phone.trim() || null,
      item_name: form.item_name.trim(),
      quantity: Number(form.quantity),
      estimated_budget:
        form.estimated_budget === '' ? null : Number(form.estimated_budget),
      priority: form.priority,
      notes: form.notes.trim() || null,
    };

    try {
      const { error } = await supabase.from('trip_requests').insert(payload);
      if (error) throw error;
      setForm(INITIAL_FORM);
      setNotice({
        type: 'success',
        text: 'Request sent successfully! Your traveler will see it in their dashboard.',
      });
    } catch (error) {
      console.error('Unable to submit request:', error);
      setNotice({
        type: 'error',
        text: 'Your request could not be sent. Please try again, or contact the organizer.',
      });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section className="form-card" id="request-form" aria-labelledby="request-form-title">
      <div className="form-top">
        <div className="form-icon"><Icon name="clipboard" size={22} /></div>
        <span className="form-label">{t("THE WISHLIST")}</span>
        <h2 id="request-form-title">{t("What can we bring you?")}</h2>
        <p>{t("Share the details. We'll keep everything in one place.")}</p>
      </div>

      {!isConfigured && (
        <div className="config-notice" role="status">
          <Icon name="shield" size={17} />
          <span>{t("Preview mode: connect Supabase to enable submissions.")}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate>
        <div className="field-row">
          <div className="form-field">
            <label htmlFor="requester_name">{t("Your name")} <span>*</span></label>
            <input
              id="requester_name"
              name="requester_name"
              maxLength="80"
              placeholder={t("e.g. Hasan Rahman")}
              autoComplete="name"
              value={form.requester_name}
              onChange={onFieldChange}
              aria-invalid={Boolean(errors.requester_name)}
            />
            {errors.requester_name && <small className="field-error">{t(errors.requester_name)}</small>}
          </div>
          <div className="form-field">
            <label htmlFor="department">{t("Department")}</label>
            <input
              id="department"
              name="department"
              maxLength="80"
              placeholder={t("e.g. MIS & IT")}
              value={form.department}
              onChange={onFieldChange}
            />
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="phone">{t("Phone or WhatsApp")} <span className="optional">{t("(optional)")}</span></label>
          <input
            id="phone"
            type="tel"
            name="phone"
            maxLength="35"
            placeholder={t("e.g. +880 17XX XXX XXX")}
            autoComplete="tel"
            value={form.phone}
            onChange={onFieldChange}
            aria-invalid={Boolean(errors.phone)}
          />
          {errors.phone && <small className="field-error">{t(errors.phone)}</small>}
        </div>

        <div className="form-field">
          <label htmlFor="item_name">{t("What do you need?")} <span>*</span></label>
          <input
            id="item_name"
            name="item_name"
            maxLength="140"
            placeholder={t("e.g. A specific book, snacks, skincare...")}
            value={form.item_name}
            onChange={onFieldChange}
            aria-invalid={Boolean(errors.item_name)}
          />
          {errors.item_name && <small className="field-error">{t(errors.item_name)}</small>}
        </div>

        <div className="field-row small-field-row">
          <div className="form-field">
            <label htmlFor="quantity">{t("Quantity")} <span>*</span></label>
            <input
              id="quantity"
              name="quantity"
              type="number"
              min="1"
              max="50"
              step="1"
              value={form.quantity}
              onChange={onFieldChange}
              aria-invalid={Boolean(errors.quantity)}
            />
            {errors.quantity && <small className="field-error">{t(errors.quantity)}</small>}
          </div>
          <div className="form-field">
            <label htmlFor="estimated_budget">{t("Estimated budget")} <span className="optional">{t("(BDT)")}</span></label>
            <div className="input-prefix-wrap">
              <span className="input-prefix">৳</span>
              <input
                id="estimated_budget"
                name="estimated_budget"
                type="number"
                inputMode="decimal"
                min="0"
                max="999999999"
                step="0.01"
                placeholder={t("Optional")}
                value={form.estimated_budget}
                onChange={onFieldChange}
                aria-invalid={Boolean(errors.estimated_budget)}
              />
            </div>
            {errors.estimated_budget && <small className="field-error">{t(errors.estimated_budget)}</small>}
          </div>
        </div>

        <div className="form-field">
          <label htmlFor="priority">{t("How important is this?")}</label>
          <select id="priority" name="priority" value={form.priority} onChange={onFieldChange}>
            <option value="normal">{t("Just a nice-to-have")}</option>
            <option value="high">{t("Really need this")}</option>
          </select>
        </div>

        <div className="form-field">
          <label htmlFor="notes">{t("Product details or shopping link")}</label>
          <textarea
            id="notes"
            name="notes"
            rows="3"
            maxLength="500"
            placeholder={t("Brand, size, color, shop link, or anything else helpful...")}
            value={form.notes}
            onChange={onFieldChange}
          />
          <span className="character-count">{form.notes.length}/500</span>
        </div>

        {notice && (
          <div className={`form-notice ${notice.type}`} role="alert">
            <Icon name={notice.type === 'success' ? 'checkCircle' : 'shield'} size={18} />
            <span>{t(notice.text)}</span>
          </div>
        )}

        <button type="submit" className="primary-button submit-button" disabled={submitting}>
          <span>{submitting ? t("Sending your request...") : t("Send my request")}</span>
          <Icon name="arrow" size={19} />
        </button>
        <p className="privacy-note"><Icon name="lock" size={14} /> {t("Your request details are visible only to the traveler.")}</p>
      </form>
    </section>
  );
}
