import { useLanguage } from '../lib/i18n.jsx';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { supabase } from '../lib/supabase.js';
import { downloadCsv, formatDate, formatMoney, STATUSES, statusLabel } from '../lib/utils.js';
import Icon from './Icon.jsx';

const PAGE_SIZE = 500;

async function fetchAllRequests() {
  const all = [];
  let offset = 0;

  for (;;) {
    const { data, error } = await supabase
      .from('trip_requests')
      .select('id,requester_name,department,phone,item_name,quantity,estimated_budget,notes,priority,status,created_at,updated_at')
      .order('created_at', { ascending: false })
      .order('id', { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1);

    if (error) throw error;
    all.push(...(data ?? []));
    if (!data || data.length < PAGE_SIZE) break;
    offset += PAGE_SIZE;
  }

  return all;
}

function StatusBadge({ status }) {
  const { t, language, setLanguage } = useLanguage();
  return <span className={`status-badge status-${status}`}><span className="status-dot" />{t(statusLabel(status))}</span>;
}

function StatusSelect({ value, onChange, disabled }) {
  const { t, language, setLanguage } = useLanguage();
  return (
    <select
      className="status-select"
      aria-label={t("Update request status")}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      disabled={disabled}
    >
      {STATUSES.map((status) => (
        <option key={status.value} value={status.value}>{t(status.label)}</option>
      ))}
    </select>
  );
}

function RequestCard({ request, onChangeStatus, busy }) {
  const { t, language, setLanguage } = useLanguage();
  return (
    <article className="mobile-request-card">
      <div className="mobile-card-top">
        <div>
          <div className="requester-avatar">{request.requester_name?.charAt(0).toUpperCase()}</div>
          <div className="request-card-identity">
            <strong>{request.requester_name}</strong>
            <small>{request.department || t("Team member")}</small>
          </div>
        </div>
        <StatusBadge status={request.status} />
      </div>
      <h3>{request.item_name}</h3>
      <p className="request-meta">{t("Qty")} {request.quantity} · {formatMoney(request.estimated_budget, language)}</p>
      {request.notes && <p className="request-notes">{request.notes}</p>}
      {request.phone && <a className="phone-link" href={`tel:${request.phone.replace(/[^+\d]/g, '')}`}>{request.phone}</a>}
      <div className="mobile-card-bottom">
        <div>
          {request.priority === 'high' && <span className="priority-pill">{t("High priority")}</span>}
          <small>{formatDate(request.created_at, language)}</small>
        </div>
        <StatusSelect value={request.status} onChange={(status) => onChangeStatus(request.id, status)} disabled={busy} />
      </div>
    </article>
  );
}

export default function TravelerDashboard({ user, onSignOut }) {
  const { t, language, setLanguage } = useLanguage();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all');

  const loadRequests = useCallback(async (silent = false) => {
    if (silent) setRefreshing(true);
    else setLoading(true);
    setError('');
    try {
      const data = await fetchAllRequests();
      setRequests(data);
    } catch (loadError) {
      console.error('Unable to retrieve requests:', loadError);
      setError('Unable to load requests. Check your connection and Supabase access rules.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const totals = useMemo(() => ({
    all: requests.length,
    pending: requests.filter((request) => request.status === 'pending').length,
    purchased: requests.filter((request) => request.status === 'purchased').length,
    delivered: requests.filter((request) => request.status === 'delivered').length,
    unavailable: requests.filter((request) => request.status === 'unavailable').length,
  }), [requests]);

  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return requests.filter((request) => {
      if (filter !== 'all' && request.status !== filter) return false;
      if (!term) return true;
      return [request.requester_name, request.department, request.item_name, request.phone, request.notes]
        .some((value) => String(value ?? '').toLocaleLowerCase().includes(term));
    });
  }, [requests, search, filter]);

  async function updateStatus(requestId, status) {
    const previous = requests.find((request) => request.id === requestId);
    if (!previous || previous.status === status) return;
    setBusyId(requestId);
    setNotice('');
    try {
      const { data, error: updateError } = await supabase
        .from('trip_requests')
        .update({ status })
        .eq('id', requestId)
        .select('id,status,updated_at')
        .single();
      if (updateError) throw updateError;
      setRequests((current) => current.map((request) => (
        request.id === data.id ? { ...request, status: data.status, updated_at: data.updated_at } : request
      )));
      setNotice({ item: previous.item_name, status });
    } catch (updateError) {
      console.error('Unable to update request:', updateError);
      setError('Could not update the status. Please refresh and try again.');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <main className="dashboard-page">
      <div className="dashboard-topbar">
        <div className="dashboard-user"><span className="user-circle"><Icon name="user" size={18} /></span><span>{user.email}</span></div>
        <button className="quiet-button" type="button" onClick={onSignOut}><Icon name="logout" size={17} /> {t("Sign out")}</button>
      </div>

      <div className="dashboard-heading">
        <div>
          <div className="section-kicker"><span className="pulse-dot green" /> {t("TRAVELER WORKSPACE")}</div>
          <h1>{t("Your trip,")} <span>{t("organized.")}</span></h1>
          <p>{t("Here's everything your team asked for. Stay on top of each item with one click.")}</p>
        </div>
        <div className="destination-tag"><Icon name="pin" size={18} /><span>{t("DESTINATION")}<strong>{t("India")}</strong></span></div>
      </div>

      <div className="stats-grid">
        <div className="stat-card"><div className="stat-icon all"><Icon name="clipboard" size={22} /></div><span>{t("Total requests")}</span><strong>{totals.all}</strong><small>{t("All submitted items")}</small></div>
        <div className="stat-card"><div className="stat-icon pending"><Icon name="clock" size={22} /></div><span>{t("Pending")}</span><strong>{totals.pending}</strong><small>{t("Yet to be reviewed")}</small></div>
        <div className="stat-card"><div className="stat-icon purchased"><Icon name="package" size={22} /></div><span>{t("Purchased")}</span><strong>{totals.purchased}</strong><small>{t("Items already found")}</small></div>
        <div className="stat-card"><div className="stat-icon delivered"><Icon name="checkCircle" size={22} /></div><span>{t("Delivered")}</span><strong>{totals.delivered}</strong><small>{t("Back with their owners")}</small></div>
      </div>

      <section className="request-list-panel" aria-labelledby="request-list-title">
        <div className="list-panel-head">
          <div>
            <span className="section-kicker">{t("THE MASTER LIST")}</span>
            <h2 id="request-list-title">{t("All requests")} <span className="count-badge">{totals.all}</span></h2>
            <p>{t("Review the details and update the status as you shop.")}</p>
          </div>
          <div className="panel-actions">
            <button className="secondary-button" type="button" onClick={() => loadRequests(true)} disabled={loading || refreshing}>
              <Icon name="refresh" size={17} className={refreshing ? 'spinning' : ''} /> {t("Refresh")}
            </button>
            <button className="secondary-button export-button" type="button" disabled={!filtered.length} onClick={() => downloadCsv(filtered)}>
              <Icon name="download" size={17} /> {t("Export CSV")}
            </button>
          </div>
        </div>

        <div className="list-controls">
          <div className="search-field"><Icon name="search" size={19} /><input aria-label={t("Search requests")} placeholder={t("Search names, items, or departments...")} value={search} onChange={(event) => setSearch(event.target.value)} /></div>
          <div className="filter-tabs" role="group" aria-label={t("Filter by status")}>
            {[{ value: 'all', label: 'All' }, ...STATUSES].map((status) => (
              <button
                type="button"
                key={status.value}
                className={filter === status.value ? 'active' : ''}
                onClick={() => setFilter(status.value)}
              >
                {t(status.label)}
              </button>
            ))}
          </div>
        </div>

        {error && <div className="dashboard-message error" role="alert">{t(error)}</div>}
        {notice && <div className="dashboard-message success" role="status"><Icon name="checkCircle" size={17} /> {language === 'bn' ? `“${notice.item}” — ${t(statusLabel(notice.status))} হিসেবে চিহ্নিত হয়েছে।` : `Marked "${notice.item}" as ${statusLabel(notice.status).toLowerCase()}.`}</div>}

        {loading ? (
          <div className="list-empty"><div className="loading-spinner" /><p>{t("Loading your requests...")}</p></div>
        ) : filtered.length === 0 ? (
          <div className="list-empty"><div className="empty-illustration"><Icon name="package" size={38} /></div><h3>{t("No requests found")}</h3><p>{requests.length ? t("Try a different search or status filter.") : t("When teammates submit items, they will appear here.")}</p></div>
        ) : (
          <>
            <div className="table-scroll">
              <table className="request-table">
                <thead><tr><th>{t("Item requested")}</th><th>{t("Requested by")}</th><th>{t("Quantity / budget")}</th><th>{t("Submitted")}</th><th>{t("Status")}</th><th>{t("Update status")}</th></tr></thead>
                <tbody>
                  {filtered.map((request) => (
                    <tr key={request.id}>
                      <td className="item-cell">
                        <strong>{request.item_name}</strong>
                        {request.priority === 'high' && <span className="priority-pill">{t("High priority")}</span>}
                        {request.notes && <span className="item-note" title={request.notes}>{request.notes}</span>}
                      </td>
                      <td><strong className="table-name">{request.requester_name}</strong><span className="table-muted">{request.department || t("Team member")}</span>{request.phone && <a href={`tel:${request.phone.replace(/[^+\d]/g, '')}`} className="phone-link">{request.phone}</a>}</td>
                      <td><strong className="quantity-value">{request.quantity} {request.quantity === 1 ? t("item") : t("items")}</strong><span className="table-muted">{formatMoney(request.estimated_budget, language)}</span></td>
                      <td className="date-cell">{formatDate(request.created_at, language)}</td>
                      <td><StatusBadge status={request.status} /></td>
                      <td><StatusSelect value={request.status} onChange={(status) => updateStatus(request.id, status)} disabled={busyId === request.id} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="mobile-request-list">
              {filtered.map((request) => (
                <RequestCard key={request.id} request={request} onChangeStatus={updateStatus} busy={busyId === request.id} />
              ))}
            </div>
          </>
        )}
        <div className="table-footer">{t("Showing")} {filtered.length} {t("of")} {totals.all} {t("requests")} <span>{totals.unavailable} {t("marked not available")}</span></div>
      </section>
    </main>
  );
}
