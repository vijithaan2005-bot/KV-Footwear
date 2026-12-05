import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiMail } from 'react-icons/fi';
import { Empty, PageHeader, fmtDateTime } from '../../components/admin/ui';
import Spinner from '../../components/ui/Spinner';
import { adminApi } from '../../services/endpoints';
import { getErr } from '../../services/api';
import useDocumentTitle from '../../hooks/useDocumentTitle';

export default function Messages() {
  useDocumentTitle('Admin · Messages');
  const [list, setList] = useState(null);
  const [openId, setOpenId] = useState(null);
  const [unreadOnly, setUnreadOnly] = useState(false);
  useEffect(() => { adminApi.messages().then((r) => setList(r.data.messages)).catch((e) => toast.error(getErr(e))); }, []);

  const open = async (m) => {
    setOpenId(openId === m._id ? null : m._id);
    if (!m.isRead) {
      try { await adminApi.markMessageRead(m._id); setList((l) => l.map((x) => (x._id === m._id ? { ...x, isRead: true } : x))); } catch (e) { toast.error(getErr(e)); }
    }
  };
  const shown = list ? (unreadOnly ? list.filter((m) => !m.isRead) : list) : null;

  return (
    <>
      <PageHeader title="Messages" subtitle="Enquiries from the contact form">
        <label className="flex cursor-pointer items-center gap-2 text-sm"><input type="checkbox" className="accent-gold" checked={unreadOnly} onChange={(e) => setUnreadOnly(e.target.checked)} /> Unread only{list ? ` (${list.filter((m) => !m.isRead).length})` : ''}</label>
      </PageHeader>
      {!shown ? <Spinner /> : shown.length === 0 ? <Empty text={unreadOnly ? 'No unread messages.' : 'No messages yet.'} /> : (
        <ul className="space-y-3">
          {shown.map((m) => (
            <li key={m._id} className={`glass overflow-hidden rounded-2xl ${m.isRead ? '' : 'border-gold/50'}`}>
              <button onClick={() => open(m)} aria-expanded={openId === m._id} className="flex w-full items-center gap-4 p-4 text-left">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-full ${m.isRead ? 'bg-white/5 text-beige/60' : 'bg-gold text-choc-900'}`}><FiMail /></span>
                <span className="min-w-0 flex-1"><span className={`block truncate ${m.isRead ? '' : 'font-bold'}`}>{m.subject}</span><span className="block truncate text-xs text-beige/60">{m.name} · {m.email}</span></span>
                <span className="hidden shrink-0 text-xs text-beige/50 sm:block">{fmtDateTime(m.createdAt)}</span>
              </button>
              {openId === m._id && (
                <div className="border-t border-white/10 p-5 text-sm">
                  <p className="whitespace-pre-wrap text-beige/90">{m.message}</p>
                  <p className="mt-4 text-xs text-beige/60">From {m.name} · <a className="text-gold underline" href={`mailto:${m.email}?subject=Re: ${encodeURIComponent(m.subject)}`}>{m.email}</a>{m.phone ? ` · ${m.phone}` : ''}</p>
                </div>)}
            </li>))}
        </ul>
      )}
    </>
  );
}
