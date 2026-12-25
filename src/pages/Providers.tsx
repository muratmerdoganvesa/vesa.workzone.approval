import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Icon } from '../components/Icon';
import { EmptyState, Spinner } from '../components/ui';
import { t } from '../i18n';
import { showAlert } from '../luigi';
import { fetchProviders } from '../services/approvalService';
import { deleteProvider, errorMessage, previewMapping, saveProvider } from '../services/providerService';
import type { ApprovalTask, ProviderDefinition } from '../services/types';

const FIELDS = [
  'id', 'title', 'type', 'requester', 'approver', 'createdAt',
  'status', 'description', 'company', 'referenceNo', 'step', 'detailUrl',
];
const STATUSES = ['pending', 'approved', 'rejected', 'sent'] as const;

const newProvider = (): ProviderDefinition => ({
  key: '',
  name: '',
  enabled: true,
  baseUrl: '',
  auth: { mode: 'apiKey', secretName: '', header: 'X-Api-Key' },
  endpoints: {
    list: 'tasks?status={status}&skip={skip}&top={top}',
    decision: 'tasks/{taskId}/decision',
  },
  mapping: { items: 'items', total: 'total', fields: {}, context: {}, statusMap: {}, statusQuery: {} },
  decisionValues: {},
});

/** Boş değer anahtarı siler; böylece API varsayılanı geçerli olur. */
const withKey = (map: Record<string, string>, key: string, value: string) => {
  const next = { ...map };
  if (value) next[key] = value;
  else delete next[key];
  return next;
};

function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className="apr-field">
      <span>{label}</span>
      {children}
      {hint && <small>{hint}</small>}
    </label>
  );
}

/** Yazarken bozulmaması için JSON metni yerelde tutulur; geçerli olunca yukarı bildirilir. */
function JsonArea({ label, value, rows, onChange }: {
  label: string;
  value: unknown;
  rows: number;
  onChange: (value: any) => void;
}) {
  const [text, setText] = useState(() => (value ? JSON.stringify(value, null, 2) : ''));
  const [invalid, setInvalid] = useState(false);
  return (
    <Field label={label} hint={invalid ? t('providers.invalidJson') : undefined}>
      <textarea
        rows={rows}
        spellCheck={false}
        value={text}
        aria-invalid={invalid}
        onChange={(e) => {
          setText(e.target.value);
          try {
            onChange(e.target.value.trim() ? JSON.parse(e.target.value) : null);
            setInvalid(false);
          } catch {
            setInvalid(true);
          }
        }}
      />
    </Field>
  );
}

function ProviderForm({ initial, isNew, onSaved, onDeleted }: {
  initial: ProviderDefinition;
  isNew: boolean;
  onSaved: (key: string) => void;
  onDeleted: () => void;
}) {
  const [draft, setDraft] = useState(initial);
  // Gelişmiş JSON'dan yapılan değişiklikte alt alanlar yeniden kurulur.
  const [revision, setRevision] = useState(0);
  const [sample, setSample] = useState<unknown>(null);
  const [preview, setPreview] = useState<ApprovalTask[] | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const patch = (change: Partial<ProviderDefinition>) => setDraft((d) => ({ ...d, ...change }));
  const auth = (change: Partial<ProviderDefinition['auth']>) =>
    setDraft((d) => ({ ...d, auth: { ...d.auth, ...change } }));
  const endpoints = (change: Partial<ProviderDefinition['endpoints']>) =>
    setDraft((d) => ({ ...d, endpoints: { ...d.endpoints, ...change } }));
  const mapping = (change: Partial<ProviderDefinition['mapping']>) =>
    setDraft((d) => ({ ...d, mapping: { ...d.mapping, ...change } }));

  const sourceValues = (status: string) =>
    Object.entries(draft.mapping.statusMap)
      .filter(([, unified]) => unified === status)
      .map(([source]) => source)
      .join(',');

  // Yalnız yazılan alan tutulur (ör. sondaki virgül); diğerleri tanımdan okunur.
  const [typing, setTyping] = useState<{ status: string; text: string } | null>(null);
  const statusValue = (status: string) =>
    typing?.status === status ? typing.text : sourceValues(status);

  const setStatus = (status: string, text: string) => {
    setTyping({ status, text });
    const statusMap: Record<string, string> = {};
    const statusQuery: Record<string, string> = {};
    STATUSES.forEach((s) => {
      const source = s === status ? text : sourceValues(s);
      const values = source.split(',').map((v) => v.trim()).filter(Boolean);
      values.forEach((v) => (statusMap[v] = s));
      // Kayıtlı sorgu değeri hâlâ listedeyse korunur.
      const saved = draft.mapping.statusQuery[s];
      if (values[0]) statusQuery[s] = values.includes(saved) ? saved : values[0];
    });
    mapping({ statusMap, statusQuery });
  };

  const run = async (action: () => Promise<void>) => {
    setBusy(true);
    setError('');
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
    }
  };

  const handleSave = () =>
    run(async () => {
      const key = draft.key.trim();
      await saveProvider({ ...draft, key });
      showAlert(t('providers.saved'), 'success');
      onSaved(key);
    });

  const handlePreview = () =>
    run(async () => {
      setPreview(null);
      setPreview((await previewMapping(draft, sample)).items);
    });

  const handleDelete = () => {
    if (!window.confirm(t('providers.deleteConfirm', { name: draft.name }))) return;
    void run(async () => {
      await deleteProvider(draft.key);
      onDeleted();
    });
  };

  const input = (value: string | null | undefined, onChange: (v: string) => void, placeholder?: string) => (
    <input value={value ?? ''} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
  );

  return (
    <>
      <div className="apr-detail apr-form">
        <h2>{isNew ? t('providers.new') : draft.name}</h2>

        <div className="apr-grid">
          <Field label={t('providers.name')}>{input(draft.name, (name) => patch({ name }))}</Field>
          <Field label={t('providers.key')} hint={t('providers.keyHint')}>
            <input
              value={draft.key}
              disabled={!isNew}
              onChange={(e) => patch({ key: e.target.value.toLowerCase() })}
            />
          </Field>
        </div>
        <Field label={t('providers.baseUrl')}>
          {input(draft.baseUrl, (baseUrl) => patch({ baseUrl }), 'https://izin.example.com/api')}
        </Field>
        <label className="apr-check">
          <input type="checkbox" checked={draft.enabled} onChange={(e) => patch({ enabled: e.target.checked })} />
          {t('providers.enabled')}
        </label>

        <h3>{t('providers.auth')}</h3>
        <div className="apr-grid">
          <Field label={t('providers.authMode')}>
            <select
              value={draft.auth.mode}
              onChange={(e) => auth({ mode: e.target.value as 'userToken' | 'apiKey' })}
            >
              <option value="apiKey">{t('providers.apiKey')}</option>
              <option value="userToken">{t('providers.userToken')}</option>
            </select>
          </Field>
          {draft.auth.mode === 'apiKey' && (
            <>
              <Field label={t('providers.secretName')} hint={t('providers.secretHint')}>
                {input(draft.auth.secretName, (secretName) => auth({ secretName }))}
              </Field>
              <Field label={t('providers.header')}>{input(draft.auth.header, (header) => auth({ header }))}</Field>
            </>
          )}
        </div>

        <h3>{t('providers.endpoints')}</h3>
        <Field label={t('providers.list')}>{input(draft.endpoints.list, (list) => endpoints({ list }))}</Field>
        <Field label={t('providers.decision')}>
          {input(draft.endpoints.decision, (decision) => endpoints({ decision }))}
        </Field>
        <div className="apr-grid">
          <Field label={t('providers.detail')}>
            {input(draft.endpoints.detail, (detail) => endpoints({ detail: detail || null }), 'tasks/{taskId}')}
          </Field>
          <Field label={t('providers.history')}>
            {input(draft.endpoints.history, (history) => endpoints({ history: history || null }))}
          </Field>
        </div>

        <h3>{t('providers.mapping')}</h3>
        <p className="apr-hint">{t('providers.mappingHint')}</p>
        <div className="apr-grid">
          <Field label={t('providers.items')}>{input(draft.mapping.items, (items) => mapping({ items }))}</Field>
          <Field label={t('providers.total')}>{input(draft.mapping.total, (total) => mapping({ total }))}</Field>
          {FIELDS.map((name) => (
            <Field key={name} label={t(`providers.field.${name}`)}>
              {input(
                draft.mapping.fields[name],
                (value) => mapping({ fields: withKey(draft.mapping.fields, name, value) }),
                name,
              )}
            </Field>
          ))}
        </div>

        <h3>{t('providers.statuses')}</h3>
        <div className="apr-grid">
          {STATUSES.map((status) => (
            <Field key={status} label={t(`status.${status}`)}>
              <input
                value={statusValue(status)}
                placeholder={status}
                onChange={(e) => setStatus(status, e.target.value)}
                onBlur={() => setTyping(null)}
              />
            </Field>
          ))}
        </div>

        <h3>{t('providers.decisionRequest')}</h3>
        <div className="apr-grid">
          {(['approve', 'reject'] as const).map((name) => (
            <Field key={name} label={t(`providers.value.${name}`)}>
              {input(
                draft.decisionValues[name],
                (value) => patch({ decisionValues: withKey(draft.decisionValues, name, value) }),
                name,
              )}
            </Field>
          ))}
        </div>
        <JsonArea
          key={`body-${revision}`}
          label={t('providers.body')}
          rows={5}
          value={draft.decisionBody}
          onChange={(decisionBody) => patch({ decisionBody })}
        />

        <h3>{t('providers.test')}</h3>
        <JsonArea label={t('providers.sample')} rows={7} value={sample} onChange={setSample} />
        <button type="button" className="apr-btn" disabled={busy || !sample} onClick={() => void handlePreview()}>
          {t('providers.preview')}
        </button>
        {preview && (
          <ul className="apr-preview">
            {preview.length === 0 && <li>{t('providers.noMatch')}</li>}
            {preview.map((task) => (
              <li key={task.id}>
                <strong>{task.title}</strong>
                <span>
                  {[task.id, task.type, task.requester, t(`status.${task.status}`)].filter(Boolean).join(' · ')}
                </span>
              </li>
            ))}
          </ul>
        )}

        <details
          // Açılırken ve kapanırken JSON alanları güncel tanımla yeniden kurulur.
          onToggle={() => setRevision((r) => r + 1)}
        >
          <summary>{t('providers.advanced')}</summary>
          <JsonArea
            key={`all-${revision}`}
            label={t('providers.definition')}
            rows={16}
            value={draft}
            onChange={(value) => {
              if (value?.auth && value.endpoints && value.mapping && value.decisionValues) {
                setDraft(isNew ? value : { ...value, key: initial.key });
              }
            }}
          />
        </details>
      </div>

      <footer className="apr-detail__footer">
        {!isNew && (
          <button type="button" className="apr-btn apr-btn--danger" disabled={busy} onClick={handleDelete}>
            {t('providers.delete')}
          </button>
        )}
        <span className="apr-error" role="alert">{error}</span>
        <button
          type="button"
          className="apr-btn apr-btn--success"
          disabled={busy || !draft.key || !draft.name || !draft.baseUrl}
          onClick={() => void handleSave()}
        >
          {t('providers.save')}
        </button>
      </footer>
    </>
  );
}

export function Providers() {
  const [providers, setProviders] = useState<ProviderDefinition[] | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [loadError, setLoadError] = useState('');

  const load = useCallback(async () => {
    try {
      const list = await fetchProviders();
      // Yönetici olmayana yalnız ad ve anahtar döner.
      if (list.some((p) => p.baseUrl === undefined)) {
        setLoadError(t('providers.forbidden'));
        setProviders([]);
        return;
      }
      setLoadError('');
      setProviders(list as unknown as ProviderDefinition[]);
    } catch (e) {
      setLoadError(errorMessage(e));
      setProviders([]);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const current = selected === '' ? newProvider() : providers?.find((p) => p.key === selected);

  return (
    <div className="apr-page">
      <header className="apr-top">
        <a className="apr-link" href="#/approval/inbox">
          <Icon name="chevronLeft" size={14} />
          {t('inbox.title')}
        </a>
        <h1>{t('providers.title')}</h1>
        {!loadError && (
          <button type="button" className="apr-btn apr-top__action" onClick={() => setSelected('')}>
            {t('providers.add')}
          </button>
        )}
      </header>

      {loadError && <div className="apr-notice" role="alert">{loadError}</div>}

      <div className={`apr-split${current ? ' is-detail' : ''}`}>
        <aside className="apr-list-panel">
          <div className="apr-list">
            {providers === null ? (
              <Spinner />
            ) : (
              providers.map((p) => (
                <button
                  key={p.key}
                  type="button"
                  className={`apr-list-item${selected === p.key ? ' is-selected' : ''}`}
                  onClick={() => setSelected(p.key)}
                >
                  <span className="apr-list-item__main">
                    <span className="apr-list-item__title">{p.name}</span>
                    <span className="apr-list-item__sub">{p.baseUrl}</span>
                  </span>
                  {!p.enabled && <span className="apr-pill">{t('providers.off')}</span>}
                </button>
              ))
            )}
          </div>
        </aside>
        <section className="apr-detail-panel">
          {current ? (
            <ProviderForm
              key={selected}
              initial={current}
              isNew={selected === ''}
              onSaved={(key) => {
                void load().then(() => setSelected(key));
              }}
              onDeleted={() => {
                setSelected(null);
                void load();
              }}
            />
          ) : (
            <EmptyState message={t('providers.pick')} />
          )}
        </section>
      </div>
    </div>
  );
}
