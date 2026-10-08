import { useEffect, useId, useRef, useState } from 'react';
import { Check, GraduationCap, Loader2 } from 'lucide-react';
import { schoolApi } from '../../api/school';
import { useLocale } from '../../contexts/LocaleContext';

const idOf = value => value == null ? '' : String(value);

export default function SchoolLevelSetting() {
  const { t, lang } = useLocale();
  const id = useId();
  const mounted = useRef(false);
  const [attempt, setAttempt] = useState(0);
  const [grades, setGrades] = useState([]);
  const [branches, setBranches] = useState([]);
  const [current, setCurrent] = useState({ grade: '', branch: '' });
  const [draft, setDraft] = useState({ grade: '', branch: '' });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(false);
    setMessage('');

    Promise.all([
      schoolApi.listGrades(lang),
      schoolApi.listBranches(null, lang),
      schoolApi.myCurriculum(),
    ]).then(([gradeList, branchList, curriculum]) => {
      // A failed or malformed branch response must never mean "no branch".
      if (!Array.isArray(gradeList) || !Array.isArray(branchList)) {
        throw new Error('Invalid school options');
      }
      if (!active) return;
      const selection = {
        grade: idOf(curriculum?.grade_id),
        branch: idOf(curriculum?.branch_id),
      };
      setGrades(gradeList.filter(grade => grade?.id != null));
      setBranches(branchList.filter(branch => branch?.id != null && branch.grade_id != null));
      setCurrent(selection);
      setDraft(selection);
    }).catch(() => {
      if (active) setLoadError(true);
    }).finally(() => {
      if (active) setLoading(false);
    });

    return () => { active = false; };
  }, [lang, attempt]);

  const nameOf = item => {
    if (!item) return '';
    return (lang || '').startsWith('ar')
      ? item.name_ar || item.name || item.name_en || idOf(item.id)
      : item.name_en || item.name || item.name_ar || idOf(item.id);
  };
  const selectedGrade = grades.find(grade => idOf(grade.id) === draft.grade);
  const availableBranches = branches.filter(branch => idOf(branch.grade_id) === draft.grade);
  const selectedBranch = availableBranches.find(branch => idOf(branch.id) === draft.branch);
  const currentGrade = grades.find(grade => idOf(grade.id) === current.grade);
  const currentBranch = branches.find(branch =>
    idOf(branch.id) === current.branch && idOf(branch.grade_id) === current.grade);
  const dirty = draft.grade !== current.grade || draft.branch !== current.branch;
  const valid = Boolean(selectedGrade) && (!availableBranches.length || Boolean(selectedBranch));
  const currentLabel = current.grade
    ? [nameOf(currentGrade) || current.grade, nameOf(currentBranch) || current.branch].filter(Boolean).join(' · ')
    : t('settings.rows.schoolNotSelected');

  const apply = async event => {
    event.preventDefault();
    if (loading || loadError || saving || !dirty) return;
    if (!selectedGrade) {
      setMessage('schoolChooseGrade');
      return;
    }
    if (availableBranches.length && !selectedBranch) {
      setMessage('schoolChooseBranch');
      return;
    }
    const next = { grade: idOf(selectedGrade.id), branch: idOf(selectedBranch?.id) };
    setSaving(true);
    setMessage('');
    try {
      // Keep the API's original ID types; strings are only for native selects.
      await schoolApi.enroll(selectedGrade.id, selectedBranch?.id ?? null);
      if (!mounted.current) return;
      setCurrent(next);
      setDraft(next);
      setMessage('schoolSaved');
    } catch {
      if (mounted.current) setMessage('schoolSaveError');
    } finally {
      if (mounted.current) setSaving(false);
    }
  };

  const cancel = () => {
    setDraft(current);
    setMessage('');
  };

  return (
    <form className="settings-row settings-school-row" onSubmit={apply} aria-labelledby={`${id}-title`}>
      <div className="settings-row-label">
        <span className="settings-icon" aria-hidden="true"><GraduationCap size={18} /></span>
        <span className="settings-label" id={`${id}-title`}>{t('settings.rows.schoolLevel')}</span>
      </div>
      <div className="settings-description" id={`${id}-description`}>
        <p>{t('settings.rows.schoolHelp')}</p>
        {!loading && !loadError && (
          <span className="settings-school-current">
            {current.grade && <Check size={13} aria-hidden="true" />}
            <span>{t('settings.rows.schoolCurrent')}: {currentLabel}</span>
          </span>
        )}
      </div>
      <div className="settings-row-control settings-school-controls" aria-busy={loading || saving}>
        {loading ? (
          <span className="settings-school-status" role="status">
            <Loader2 size={16} className="animate-spin" aria-hidden="true" />
            {t('settings.rows.loading')}
          </span>
        ) : loadError ? (
          <div className="settings-school-error">
            <p role="alert">{t('settings.rows.schoolLoadError')}</p>
            <button type="button" className="settings-secondary-button" onClick={() => setAttempt(value => value + 1)}>
              {t('settings.rows.retry')}
            </button>
          </div>
        ) : !grades.length ? (
          <p className="settings-school-status" role="status">{t('settings.rows.schoolNoLevels')}</p>
        ) : (
          <>
            <div className="settings-school-fields">
              <label className="settings-school-field" htmlFor={`${id}-grade`}>
                <span>{t('settings.rows.grade')}</span>
                <select
                  id={`${id}-grade`}
                  value={draft.grade}
                  disabled={saving}
                  required
                  aria-describedby={`${id}-description`}
                  onChange={event => {
                    setDraft({ grade: event.target.value, branch: '' });
                    setMessage('');
                  }}
                >
                  <option value="" disabled>{t('settings.rows.schoolChooseGrade')}</option>
                  {draft.grade && !selectedGrade && <option value={draft.grade} disabled>{draft.grade}</option>}
                  {grades.map(grade => <option key={idOf(grade.id)} value={idOf(grade.id)}>{nameOf(grade)}</option>)}
                </select>
              </label>
              {availableBranches.length > 0 && (
                <label className="settings-school-field" htmlFor={`${id}-branch`}>
                  <span>{t('settings.rows.branch')}</span>
                  <select
                    id={`${id}-branch`}
                    value={selectedBranch ? draft.branch : ''}
                    disabled={saving}
                    required
                    aria-describedby={`${id}-description`}
                    onChange={event => {
                      setDraft(value => ({ ...value, branch: event.target.value }));
                      setMessage('');
                    }}
                  >
                    <option value="" disabled>{t('settings.rows.schoolChooseBranch')}</option>
                    {availableBranches.map(branch => <option key={idOf(branch.id)} value={idOf(branch.id)}>{nameOf(branch)}</option>)}
                  </select>
                </label>
              )}
            </div>
            {dirty && (
              <div className="settings-school-actions">
                <button type="submit" className="settings-primary-button" disabled={saving || !valid}>
                  {saving && <Loader2 size={14} className="animate-spin" aria-hidden="true" />}
                  {t(saving ? 'settings.rows.saving' : 'settings.rows.apply')}
                </button>
                <button type="button" className="settings-secondary-button" onClick={cancel} disabled={saving}>
                  {t('settings.rows.cancel')}
                </button>
              </div>
            )}
            {message && (
              <p className={message === 'schoolSaved' ? 'settings-school-success' : 'settings-school-error'} role={message === 'schoolSaved' ? 'status' : 'alert'}>
                {t(`settings.rows.${message}`)}
              </p>
            )}
          </>
        )}
      </div>
    </form>
  );
}
