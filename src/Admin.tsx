import * as AlertDialog from '@radix-ui/react-alert-dialog';
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged, signInWithEmailAndPassword, signOut, type User } from './auth';
import { ArrowLeft, ArrowUpRight, Check, Eye, Folder, ImagePlus, LayoutGrid, LogOut, Plus, Save, Search, Settings2, Star, Briefcase, Sparkles, Trash2, Upload } from 'lucide-react';
import { demoMode } from './runtime';
import { deleteProject, errorMessage, loadPortfolio, saveProfile, saveProject, uploadCv, uploadImage } from './data';
import { defaultProfile, emptyProject, projectCollection, safeUrl, safeImageUrl, sortProjects, validateProject, type Profile, type Project, type Experience } from './model';
import { cn, Mark, Notice, ProjectPreview } from './ui';
import { initialProjects } from './content';
import ExperienceEditor from './ExperienceEditor';
import AiSettings from './AiSettings';
import CaseStoryEditor from './CaseStoryEditor';
import PreviewMigration from './PreviewMigration';
import { defaultWhatsAppMessage, normalizeWhatsAppNumber } from './contact';
import { applyAdminMetadata } from './seo';
import { ApiError } from './http-api';
function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) { return <label className="field"><span>{label}</span>{children}{hint && <small>{hint}</small>}</label>; }
function ImageField({ value, onChange, label, onBusyChange, disabled = false }: { value: string; onChange: (value: string) => void; label: string; onBusyChange: (busy: boolean) => void; disabled?: boolean }) {
  const [busy, setBusy] = useState(false); const [error, setError] = useState('');
  async function upload(file?: File) { if (!file) return; setBusy(true); onBusyChange(true); setError(''); try { onChange(await uploadImage(file)); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); onBusyChange(false); } }
  return <div className="field"><span>{label}</span><label className={cn('upload-field', busy && 'opacity-60')}>
    {value && (safeImageUrl(value) || (demoMode && value.startsWith('data:image/'))) ? <img src={value} alt="Preview gambar"/> : <ImagePlus size={26}/>}
    <span>{busy ? 'Memproses gambar…' : value ? 'Ganti gambar' : 'Pilih gambar'}<small>JPG, PNG, WebP · maks. 2 MB</small></span>
    <input type="file" accept="image/jpeg,image/png,image/webp" aria-label={label} disabled={busy || disabled} onChange={e => { void upload(e.target.files?.[0]); e.target.value = ''; }}/>
  </label>{value && <button type="button" className="text-link text-sm" disabled={busy || disabled} onClick={() => onChange('')}>Lepas gambar</button>}{error && <Notice error>{error}</Notice>}</div>;
}
function Login({ error: accessError }: { error: string }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [retryUntil, setRetryUntil] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);

  useEffect(() => {
    if (!retryUntil) return;
    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((retryUntil - Date.now()) / 1000));
      setSecondsLeft(remaining);
      if (!remaining) {
        setRetryUntil(0);
        setError('');
      }
    }, 250);
    return () => window.clearInterval(timer);
  }, [retryUntil]);

  async function login(event: FormEvent) {
    event.preventDefault();
    if (busy || Date.now() < retryUntil) return;
    setBusy(true);
    setError('');
    try {
      await signInWithEmailAndPassword(email, password);
    } catch (value) {
      setError(errorMessage(value));
      if (value instanceof ApiError && value.status === 429 && value.retryAfter) {
        setSecondsLeft(value.retryAfter);
        setRetryUntil(Date.now() + value.retryAfter * 1000);
      }
    } finally {
      setBusy(false);
    }
  }

  const countdown = `${Math.floor(secondsLeft / 60)}:${String(secondsLeft % 60).padStart(2, '0')}`;

  return <main className="login-page portfolio-admin">
    <Link to="/" className="text-link"><ArrowLeft size={16} aria-hidden="true"/> Kembali ke portfolio</Link>
    <div className="login-card">
      <Mark/>
      <h1>Admin portfolio</h1>
      <p className="muted">Masuk untuk mengelola karya dan ceritamu.</p>
      <form onSubmit={login}>
        <Field label="Email"><input required type="email" autoComplete="username" value={email} onChange={event => setEmail(event.target.value)}/></Field>
        <Field label="Password"><input required type="password" autoComplete="current-password" value={password} onChange={event => setPassword(event.target.value)}/></Field>
        {(error || accessError) && <Notice error>{error || accessError}</Notice>}
        <button className="button button-primary w-full" disabled={busy || secondsLeft > 0}>
          {secondsLeft > 0 ? `Coba lagi dalam ${countdown}` : busy ? 'Memeriksa…' : 'Masuk ke admin'}
          <ArrowUpRight size={16} aria-hidden="true"/>
        </button>
      </form>
    </div>
  </main>;
}
export default function Admin() {
  const [user, setUser] = useState<User | null>(null); const [allowed, setAllowed] = useState(demoMode); const [checking, setChecking] = useState(!demoMode); const [accessError, setAccessError] = useState('');
  const [importing, setImporting] = useState(false); const [importError, setImportError] = useState('');
  const [projects, setProjects] = useState<Project[]>([]); const [profile, setProfile] = useState<Profile>(defaultProfile); const [loaded, setLoaded] = useState(false); const [loadError, setLoadError] = useState('');
  const [deletedTitle, setDeletedTitle] = useState('');
  const [experiences, setExperiences] = useState<Experience[]>([]);
  const [cvUrl, setCvUrl] = useState('');
  const [tab, setTab] = useState<'projects' | 'profile' | 'experience' | 'ai'>('projects'); const [editing, setEditing] = useState<Project | null>(null); const [search, setSearch] = useState('');
  useEffect(() => { applyAdminMetadata(); if (demoMode) return; return onAuthStateChanged(current => { setUser(current); setAllowed(!!current); setChecking(false); setAccessError(''); }); }, []);
  useEffect(() => { if (!allowed) { setLoaded(false); setProjects([]); setExperiences([]); return; } let active = true; loadPortfolio(true).then(data => { if (active) { setProjects(data.projects); setProfile(data.profile); setCvUrl(data.cvUrl); setExperiences(data.experiences); setLoaded(true); } }).catch(e => { if (active) setLoadError(errorMessage(e)); }); return () => { active = false; }; }, [allowed]);
  async function importPortfolio() {
    setImporting(true); setImportError('');
    try {
      const missing = initialProjects.filter(p => !projects.some(existing => existing.id === p.id));
      for (const project of missing) { await saveProject(project); setProjects(previous => sortProjects([...previous, project])); }
      await saveProfile(profile);
    } catch (e) { setImportError(errorMessage(e)); } finally { setImporting(false); }
  }
  if (checking) return <div className="state-page page-container" role="status">Memeriksa akses admin…</div>;
  if (!allowed) return <Login error={accessError}/>;
  const matching = projects.filter(p => `${p.title} ${p.tags.join(' ')}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="admin-layout portfolio-admin"><aside className="admin-sidebar"><Link to="/" className="brand"><Mark/><span>Studio<span className="brand-dot">.</span></span></Link><p className="eyebrow sidebar-label">YOUR WORKSPACE</p><nav aria-label="Navigasi admin"><button aria-pressed={tab === 'projects'} className={cn(tab === 'projects' && 'active')} onClick={() => { setTab('projects'); setEditing(null); }}><LayoutGrid size={17}/> Proyek <span>{projects.length}</span></button><button aria-pressed={tab === 'profile'} className={cn(tab === 'profile' && 'active')} onClick={() => { setTab('profile'); setEditing(null); }}><Settings2 size={17}/> Profil & kontak</button><button aria-pressed={tab === "experience"} className={cn(tab === "experience" && "active")} onClick={() => { setTab("experience"); setEditing(null); }}><Briefcase size={17}/> Pengalaman</button><button aria-pressed={tab === "ai"} className={cn(tab === "ai" && "active")} onClick={() => { setTab("ai"); setEditing(null); }}><Sparkles size={17}/> AI twin</button></nav><div className="sidebar-bottom"><Link to="/" target="_blank" className="text-link">Lihat portfolio <ArrowUpRight size={15}/></Link><div className="admin-identity"><span>{profile.name.slice(0, 1)}</span><div>{profile.name}<small>{demoMode ? 'Preview lokal' : user?.email}</small></div></div>{!demoMode && <button className="text-link" onClick={() => void signOut().catch(e => setAccessError(errorMessage(e)))}><LogOut size={15}/> Keluar</button>}</div></aside><div className="admin-main"><header className="admin-topbar"><span>Workspace <span className="muted">/ {{ projects: 'Proyek', profile: 'Profil', experience: 'Pengalaman', ai: 'AI twin' }[tab]}{editing ? ' / Editor' : ''}</span></span><div className="flex items-center gap-4"><Link to="/" target="_blank" className="text-link">Buka website <ArrowUpRight size={14}/></Link>{!demoMode && <button className="icon-button" aria-label="Keluar dari admin" onClick={() => void signOut().catch(e => setAccessError(errorMessage(e)))}><LogOut size={15}/></button>}</div></header><main className="admin-content">{demoMode && <Notice>Preview lokal. Konten tersimpan di browser. Kembali ke mode server untuk menyimpan ke PostgreSQL.</Notice>}{loadError ? <><Notice error>{loadError}</Notice><button className="button" onClick={() => window.location.reload()}>Coba lagi</button></> : !loaded ? <p role="status">Memuat konten…</p> : editing ? <ProjectEditor key={editing.id} project={editing} onDeleted={projects.some(p => p.id === editing.id) ? () => {
    setProjects(previous => previous.filter(p => p.id !== editing.id));
    setDeletedTitle(editing.title);
    setEditing(null);
  } : undefined} onBack={() => setEditing(null)} onSaved={p => { setProjects(previous => sortProjects([...previous.filter(item => item.id !== p.id), p])); setEditing(p); }}/ > : tab === 'profile' ? <ProfileEditor initial={profile} onSaved={setProfile} cvUrl={cvUrl} onCvUploaded={setCvUrl}/> : tab === 'experience' ? <ExperienceEditor items={experiences} onSaved={e => setExperiences(previous => [...previous.filter(p => p.id !== e.id), e].sort((a, b) => a.order - b.order))}/> : tab === 'ai' ? <AiSettings/> : <><div className="admin-page-heading"><div><h1>Proyek kamu<span className="accent">.</span></h1><p className="muted">Kelola karya yang ingin kamu bagikan.</p></div><button className="button button-primary" onClick={() => setEditing({ ...emptyProject(), order: Math.max(0, ...projects.map(p => p.order)) + 1 })}><Plus size={17}/> Tambah proyek</button></div>{!demoMode && initialProjects.some(p => !projects.some(existing => existing.id === p.id)) && <div className="import-panel"><div><strong>Konten portfolio lama sudah disiapkan.</strong><p>Tambahkan proyek dari contoh yang belum ada. Proyek yang sudah ada tetap tersimpan.</p></div><button className="button" disabled={importing} onClick={() => void importPortfolio()}>{importing ? "Mengimpor…" : "Import portfolio lama"}</button>{importError && <Notice error>{importError}</Notice>}</div>}<PreviewMigration onImported={() => window.location.reload()}/><div className="admin-stats"><div><Folder size={18}/><span>Total proyek<strong>{projects.length}</strong></span></div><div><Eye size={18}/><span>Published<strong>{projects.filter(p => p.published).length}</strong></span></div><div><Star size={18}/><span>Unggulan<strong>{projects.filter(p => p.published && p.featured).length}</strong></span></div></div>{deletedTitle && <Notice>Proyek “{deletedTitle}” sudah dihapus.</Notice>}<div className="project-list-panel"><div className="list-toolbar"><h2>Semua proyek <span>{projects.length}</span></h2><label className="search-field"><Search size={16}/><input aria-label="Cari proyek" placeholder="Cari proyek…" value={search} onChange={e => setSearch(e.target.value)}/></label></div><div className="project-table">{matching.length ? matching.map(p => <div className="project-row" key={p.id}><div className="project-row-title"><span className="project-initial">{p.title.slice(0, 1)}</span><div><strong>{p.title}</strong><small>{p.category}{p.year ? ` · ${p.year}` : ""}</small></div></div><span className={cn('status-pill', p.published && 'published')}>{p.published ? 'Published' : 'Draft'}</span><span className="featured-cell">{p.featured && <Star size={14}/>}</span><button className="button button-small" aria-label={`Edit ${p.title}`} onClick={() => setEditing(p)}>Edit <ArrowUpRight size={14}/></button></div>) : <div className="empty-state"><p>{search ? 'Tidak ada proyek yang cocok.' : 'Mulai dengan proyek pertamamu.'}</p><button className="button" onClick={() => search ? setSearch('') : setEditing(emptyProject())}>{search ? 'Hapus pencarian' : 'Tambah proyek'}</button></div>}</div></div><p className="admin-help">Tip: simpan sebagai draft dulu. Publish saat kamu siap membagikannya.</p></>}</main></div></div>;
}
function GalleryEditor({ images, onChange, onBusyChange, disabled }: { images: string[]; onChange: (images: string[]) => void; onBusyChange: (busy: boolean) => void; disabled: boolean }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function upload(files: File[]) {
    if (!files.length) return;
    if (images.length + files.length > 12) {
      setError('Maksimal 12 screenshot tambahan.');
      return;
    }
    setBusy(true);
    onBusyChange(true);
    setError('');
    const uploaded = [...images];
    try {
      for (const file of files) {
        uploaded.push(await uploadImage(file));
        onChange([...uploaded]);
      }
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(false);
      onBusyChange(false);
    }
  }

  function move(index: number, direction: number) {
    const next = [...images];
    const target = index + direction;
    [next[index], next[target]] = [next[target], next[index]];
    onChange(next);
  }

  return <div className="field gallery-editor">
    <span>Screenshot tambahan</span>
    <small>Hingga 12 gambar. JPG, PNG, WebP · maks. 2 MB per gambar.</small>
    {images.length > 0 && <ol className="gallery-editor-list">
      {images.map((url, index) => <li key={index}>
        <img src={url} alt={`Preview screenshot ${index + 1}`}/>
        <span>Screenshot {index + 1}</span>
        <div className="gallery-editor-actions">
          <button type="button" className="button button-small" disabled={busy || index === 0} onClick={() => move(index, -1)} aria-label={`Pindahkan screenshot ${index + 1} ke atas`}>↑</button>
          <button type="button" className="button button-small" disabled={busy || index === images.length - 1} onClick={() => move(index, 1)} aria-label={`Pindahkan screenshot ${index + 1} ke bawah`}>↓</button>
          <button type="button" className="button button-small" disabled={busy} onClick={() => onChange(images.filter((_, i) => i !== index))} aria-label={`Lepas screenshot ${index + 1}`}>Lepas</button>
        </div>
      </li>)}
    </ol>}
    <label className="gallery-upload button">
      <ImagePlus size={16} aria-hidden="true"/> {busy ? 'Mengunggah…' : 'Tambah screenshot'}
      <input type="file" accept="image/jpeg,image/png,image/webp" multiple disabled={disabled || busy || images.length >= 12} aria-label="Tambah screenshot proyek" onChange={event => {
        void upload(Array.from(event.target.files ?? []));
        event.target.value = '';
      }}/>
    </label>
    {error && <Notice error>{error}</Notice>}
  </div>;
}

function ProjectEditor({ project, onBack, onSaved, onDeleted }: {
  project: Project;
  onBack: () => void;
  onSaved: (project: Project) => void;
  onDeleted?: () => void;
}) {
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteError, setDeleteError] = useState('');
  const [coverBusy, setCoverBusy] = useState(false); const [galleryBusy, setGalleryBusy] = useState(false); const uploadBusy = coverBusy || galleryBusy; const [form, setForm] = useState(project); const [tags, setTags] = useState(project.tags.join(', ')); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [success, setSuccess] = useState('');
  function update<K extends keyof Project>(key: K, value: Project[K]) { setForm(p => ({ ...p, [key]: value })); setSuccess(''); }
  const preview = { ...form, tags: tags.split(',').map(t => t.trim()).filter(Boolean) };
  async function remove() {
    if (!onDeleted || busy || uploadBusy) return;
    setDeleteError('');
    setBusy(true);
    try {
      await deleteProject(project.id);
      onDeleted();
    } catch (error) {
      setDeleteError(errorMessage(error));
    } finally {
      setBusy(false);
    }
  }

  async function submit(e: FormEvent) { e.preventDefault(); if (busy || uploadBusy) return; setError(''); setSuccess(''); const data = { ...preview, collection: projectCollection(preview), title: form.title.trim(), summary: form.summary.trim(), tags: [...new Set(preview.tags)] }; const validation = validateProject({ ...data, imageUrl: demoMode && data.imageUrl.startsWith('data:image/') ? '' : data.imageUrl, imageUrls: demoMode ? (data.imageUrls ?? []).filter(url => !url.startsWith('data:image/')) : data.imageUrls }); if (validation) { setError(validation); return; } setBusy(true); try { await saveProject(data); onSaved(data); setSuccess(data.published ? 'Proyek sudah dipublikasikan.' : 'Draft tersimpan.'); } catch (e) { setError(errorMessage(e)); } finally { setBusy(false); } }
  return <><button className="text-link mb-6" onClick={onBack}><ArrowLeft size={16}/> Semua proyek</button><div className="admin-page-heading"><div><p className="eyebrow">PROJECT EDITOR</p><h1>{project.title || 'Proyek baru'}<span className="accent">.</span></h1></div><ProjectPreview project={preview} trigger={<button className="button"><Eye size={16}/> Preview</button>}/></div><form onSubmit={submit} className="editor-grid"><div className="editor-panel"><h2>Informasi proyek</h2><Field label="Nama proyek"><input required maxLength={100} value={form.title} onChange={e => update('title', e.target.value)} placeholder="Apa yang kamu bangun?"/></Field><Field label="Ringkasan" hint="Satu atau dua kalimat tentang manfaat proyek ini."><textarea required maxLength={400} rows={3} value={form.summary} onChange={e => update('summary', e.target.value)}/></Field><Field label="Halaman proyek" hint="Pilih halaman portfolio yang menampilkan proyek ini."><select className="project-collection-select" value={projectCollection(form)} onChange={event => update('collection', event.target.value === 'xr-game' ? 'xr-game' : 'engineering')}><option value="engineering">Engineering</option><option value="xr-game">XR &amp; Game</option></select></Field><div className="form-two"><Field label="Label kategori"><input required maxLength={60} value={form.category} onChange={e => update('category', e.target.value)}/></Field><Field label="Tahun (opsional)"><input pattern="[0-9]{4}" maxLength={4} value={form.year} onChange={e => update('year', e.target.value)}/></Field></div><Field label="Teknologi" hint="Pisahkan dengan koma, misalnya React, Go, PostgreSQL."><input value={tags} onChange={e => { setTags(e.target.value); setSuccess(''); }}/></Field><CaseStoryEditor initialDetails={project.details} onChange={details => update('details', details)}/></div><div><div className="editor-panel"><h2>Screenshot & link</h2><ImageField onBusyChange={setCoverBusy} disabled={galleryBusy} label="Cover proyek" value={form.imageUrl} onChange={v => update('imageUrl', v)}/><GalleryEditor images={form.imageUrls ?? []} onBusyChange={setGalleryBusy} disabled={coverBusy} onChange={images => update('imageUrls', images)}/><Field label="Link demo (opsional)"><input type="url" maxLength={2000} placeholder="https://…" value={form.demoUrl} onChange={e => update('demoUrl', e.target.value)}/></Field><Field label="Video YouTube (opsional)" hint="Tempel URL watch, Shorts, atau youtu.be. Hanya tautannya yang disimpan."><input type="url" maxLength={2000} placeholder="https://www.youtube.com/watch?v=…" value={form.videoUrl || ""} onChange={e => update("videoUrl", e.target.value)}/></Field><Field label="Link repository (opsional)"><input type="url" maxLength={2000} placeholder="https://github.com/…" value={form.githubUrl} onChange={e => update('githubUrl', e.target.value)}/></Field></div><div className="editor-panel"><h2>Publikasi</h2><label className="check-field"><input type="checkbox" checked={form.published} onChange={e => update('published', e.target.checked)}/><span>Publish ke portfolio<small>Matikan untuk menyimpan sebagai draft.</small></span></label><label className="check-field"><input type="checkbox" checked={form.featured} onChange={e => update('featured', e.target.checked)}/><span>Proyek unggulan<small>Semua proyek terbit yang ditandai tampil di beranda, sesuai urutan tampilan.</small></span></label><Field label="Urutan tampilan" hint="Angka lebih kecil muncul lebih dahulu."><input required type="number" min={0} max={9999} step={1} value={form.order} onChange={e => update('order', Number(e.target.value))}/></Field>{error && <Notice error>{error}</Notice>}{success && <Notice><Check size={15}/> {success}</Notice>}<button className="button button-primary w-full" disabled={busy || uploadBusy}><Save size={16}/>{busy ? 'Menyimpan…' : form.published ? 'Simpan & publish' : 'Simpan draft'}</button>
      {onDeleted && <AlertDialog.Root open={deleteOpen} onOpenChange={open => {
        if (busy) return;
        setDeleteError('');
        setDeleteOpen(open);
      }}>
        <AlertDialog.Trigger type="button" className="button button-delete w-full mt-3" disabled={busy || uploadBusy}>
          <Trash2 size={16} aria-hidden="true"/> Hapus proyek
        </AlertDialog.Trigger>
        <AlertDialog.Portal>
          <AlertDialog.Overlay className="dialog-overlay"/>
          <AlertDialog.Content className="dialog-content portfolio-admin">
            <div className="dialog-heading">
              <AlertDialog.Title>Hapus “{project.title}”?</AlertDialog.Title>
            </div>
            <AlertDialog.Description>Proyek akan dihapus permanen dari admin dan portfolio publik.</AlertDialog.Description>
            {deleteError && <Notice error>{deleteError}</Notice>}
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <AlertDialog.Cancel type="button" className="button" disabled={busy}>Batal</AlertDialog.Cancel>
              <button type="button" className="button button-delete" disabled={busy} onClick={() => void remove()}>
                {busy ? 'Menghapus…' : 'Hapus permanen'}
              </button>
            </div>
          </AlertDialog.Content>
        </AlertDialog.Portal>
      </AlertDialog.Root>}
</div></div></form></>;
}
function CvEditor({ cvUrl, onUploaded }: { cvUrl: string; onUploaded: (url: string) => void }) {
  const [file, setFile] = useState<File>();
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [uploaded, setUploaded] = useState(false);

  async function publish() {
    if (!file) return;
    setBusy(true);
    setError('');
    try {
      onUploaded(await uploadCv(file));
      setFile(undefined);
      if (fileInput.current) fileInput.current.value = '';
      setUploaded(true);
    } catch (value) {
      setError(errorMessage(value));
    } finally {
      setBusy(false);
    }
  }

  return <section className="editor-panel cv-editor" aria-labelledby="cv-editor-title">
    <h2 id="cv-editor-title">CV publik</h2>
    <Field label="Pilih CV (PDF)" hint="Maksimal 2 MB. Unggah untuk menerbitkan CV terbaru.">
      <input ref={fileInput} type="file" accept=".pdf,application/pdf" disabled={busy} onChange={event => {
        setFile(event.currentTarget.files?.[0]);
        setError('');
        setUploaded(false);
      }}/>
    </Field>
    <div className="cv-editor-actions">
      <button className="button button-primary" type="button" onClick={() => void publish()} disabled={busy || !file}>
        <Upload size={16} aria-hidden="true"/>{busy ? 'Mengunggah…' : 'Unggah CV'}
      </button>
      {cvUrl && <a className="button" href={cvUrl} download="CV-Portfolio.pdf">Unduh CV aktif</a>}
    </div>
    {error && <Notice error>{error}</Notice>}
    {uploaded && <Notice><Check size={15} aria-hidden="true"/> CV terbaru sudah tersedia di portfolio.</Notice>}
  </section>;
}

function ProfileEditor({ initial, onSaved, cvUrl, onCvUploaded }: {
  initial: Profile;
  onSaved: (profile: Profile) => void;
  cvUrl: string;
  onCvUploaded: (url: string) => void;
}) {
  const [uploadBusy, setUploadBusy] = useState(false);
  const [form, setForm] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  function update<K extends keyof Profile>(key: K, value: Profile[K]) {
    setForm(previous => ({ ...previous, [key]: value }));
    setSuccess(false);
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (uploadBusy) return;
    setError('');
    setSuccess(false);

    for (const link of [form.githubUrl, form.linkedinUrl]) {
      if (link && !safeUrl(link)) {
        setError('Gunakan URL http/https yang valid.');
        return;
      }
    }

    const rawNumber = form.whatsAppNumber?.trim() || '';
    const whatsAppNumber = normalizeWhatsAppNumber(rawNumber);
    if (rawNumber && !whatsAppNumber) {
      setError('Masukkan nomor WhatsApp yang valid, misalnya 081234567890 atau +6281234567890.');
      return;
    }

    const updated = { ...form, whatsAppNumber, whatsAppMessage: form.whatsAppMessage?.trim() || '' };
    setBusy(true);
    try {
      await saveProfile(updated);
      onSaved(updated);
      setSuccess(true);
    } catch (value) {
      setError(errorMessage(value));
    } finally {
      setBusy(false);
    }
  }

  return <>
    <div className="admin-page-heading">
      <div><p className="eyebrow">THE HUMAN BEHIND THE CODE</p><h1>Profil &amp; kontak<span className="accent">.</span></h1><p className="muted">Buat portfolio ini terasa seperti kamu.</p></div>
    </div>
    <form className="editor-grid" onSubmit={submit}>
      <div className="editor-panel">
        <h2>Perkenalan</h2>
        <Field label="Nama"><input required maxLength={80} value={form.name} onChange={event => update('name', event.target.value)}/></Field>
        <div className="form-two">
          <Field label="Role"><input required maxLength={80} value={form.role} onChange={event => update('role', event.target.value)}/></Field>
          <Field label="Lokasi"><input required maxLength={80} value={form.location} onChange={event => update('location', event.target.value)}/></Field>
        </div>
        <Field label="Headline" hint="Gunakan baris baru untuk memisahkan kalimat di hero."><textarea required maxLength={180} rows={3} value={form.headline} onChange={event => update('headline', event.target.value)}/></Field>
        <Field label="Intro"><textarea required maxLength={500} rows={3} value={form.intro} onChange={event => update('intro', event.target.value)}/></Field>
        <Field label="Tentang saya"><textarea required maxLength={5000} rows={7} value={form.about} onChange={event => update('about', event.target.value)}/></Field>
      </div>
      <div>
        <div className="editor-panel">
          <h2>Portrait</h2>
          <ImageField onBusyChange={setUploadBusy} label="Foto profil" value={form.photoUrl} onChange={value => update('photoUrl', value)}/>
          <p className="muted text-sm">Foto vertikal dengan wajah di tengah akan tampil paling baik.</p>
        </div>
        <CvEditor cvUrl={cvUrl} onUploaded={onCvUploaded}/>
        <div className="editor-panel">
          <h2>Kontak &amp; sosial</h2>
          <Field label="Email publik"><input type="email" maxLength={254} value={form.email} onChange={event => update('email', event.target.value)}/></Field>
          <Field label="Nomor WhatsApp" hint="Kosongkan untuk menyembunyikan tombol WhatsApp.">
            <input type="tel" autoComplete="tel" maxLength={32} value={form.whatsAppNumber ?? ''} onChange={event => update('whatsAppNumber', event.target.value)}/>
          </Field>
          <Field label="Pesan awal WhatsApp" hint="Pengunjung bisa mengubah pesan di WhatsApp sebelum mengirimnya.">
            <textarea rows={3} maxLength={500} placeholder={defaultWhatsAppMessage} value={form.whatsAppMessage ?? ''} onChange={event => update('whatsAppMessage', event.target.value)}/>
          </Field>
          <Field label="GitHub"><input type="url" maxLength={2000} value={form.githubUrl} onChange={event => update('githubUrl', event.target.value)}/></Field>
          <Field label="LinkedIn"><input type="url" maxLength={2000} value={form.linkedinUrl} onChange={event => update('linkedinUrl', event.target.value)}/></Field>
          <label className="check-field"><input type="checkbox" checked={form.available} onChange={event => update('available', event.target.checked)}/><span>Terbuka untuk peluang &amp; kolaborasi</span></label>
          {error && <Notice error>{error}</Notice>}
          {success && <Notice><Check size={15} aria-hidden="true"/> Profil berhasil diperbarui.</Notice>}
          <button className="button button-primary w-full" disabled={busy || uploadBusy}><Save size={16} aria-hidden="true"/>{busy ? 'Menyimpan…' : 'Simpan profil'}</button>
        </div>
      </div>
    </form>
  </>;
}
