import ProjectStory from './ProjectStory';
import ProjectGallery from './ProjectGallery';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import * as Dialog from '@radix-ui/react-dialog';
import { ArrowUpRight, Code2, Gamepad2, Headset, X } from 'lucide-react';
import type { ReactNode } from 'react';
import VideoPlayer from './VideoPlayer';
import { demoMode } from './runtime';
import { safeUrl, safeImageUrl, type Project } from './model';
export function cn(...values: ClassValue[]) { return twMerge(clsx(values)); }
export function Mark() { return <span className="brand-mark" aria-hidden="true"><i/><i/></span>; }
export function ExternalLink({ href, children, className }: { href: string; children: ReactNode; className?: string }) {
  const url = safeUrl(href);
  return url ? <a className={className} href={url} target="_blank" rel="noopener noreferrer">{children}</a> : null;
}
export function Notice({ children, error = false }: { children: ReactNode; error?: boolean }) { return <p className={cn('notice', error && 'notice-error')} role={error ? 'alert' : 'status'}>{children}</p>; }
export function ProjectArt({ project, compact = false }: { project: Project; compact?: boolean }) {
  const image = safeImageUrl(project.imageUrl) || (demoMode && project.imageUrl.startsWith('data:image/') ? project.imageUrl : '');
  if (image) return <img className="project-image" src={image} alt={`Screenshot ${project.title}`} loading="lazy"/>;
  if (demoMode && project.id === 'atlas') return <div className="project-art atlas-art" aria-hidden="true"><div className="mini-window"><div className="mini-top"><span>◉ atlas</span><span>Workspace / Overview</span><span>•••</span></div><div className="mini-workspace"><aside><b>Workspace</b><span>▦ Overview</span><span>◷ My tasks</span><span>▤ Projects</span><span>◉ Team</span></aside><div className="mini-main"><small>YOUR WORKSPACE</small><h4>Make room for great work.</h4><div className="mini-stats"><div>In progress<b>12</b></div><div>Completed<b>28</b></div><div>Team members<b>08</b></div></div><div className="mini-tasks"><span>Recent projects <b>↗</b></span><p><i/>Website redesign <em>In progress</em></p><p><i/>Design system <em>In review</em></p><p><i/>API integration <em>Planning</em></p></div></div></div></div></div>;
  if (demoMode && project.id === 'tempo') return <div className="project-art tempo-art" aria-hidden="true"><div className="tempo-screen"><div className="tempo-top">tempo <span>THURSDAY, 12 NOV</span></div><small>A LITTLE BETTER, EVERY DAY</small><h4>Find your rhythm.</h4><div className="tempo-ring"><strong>75<span>%</span></strong><small>DAILY PROGRESS</small></div><div className="habit"><span>↗ Morning movement</span><b>✓</b></div><div className="habit"><span>▤ Read a few pages</span><b>✓</b></div><div className="habit"><span>◌ Make something</span><b>○</b></div></div></div>;
  const Icon = compact && project.category === 'XR & simulation' ? Headset
    : compact && project.category === 'Game development' ? Gamepad2 : Code2;
  return <div className="project-art generic-art" aria-hidden="true"><Icon size={40}/>{!compact && <span>{project.title}</span>}<small>{project.category}</small></div>;
}
export function ProjectPreview({ project, trigger }: { project: Project; trigger: ReactNode }) {
  return <Dialog.Root><Dialog.Trigger asChild>{trigger}</Dialog.Trigger><Dialog.Portal><Dialog.Overlay className="dialog-overlay"/><Dialog.Content className="dialog-content portfolio-admin"><div className="dialog-heading"><div><p className="eyebrow">PREVIEW {project.published ? '· PUBLISHED' : '· DRAFT'}</p><Dialog.Title>{project.title || 'Proyek baru'}</Dialog.Title></div><Dialog.Close className="icon-button" aria-label="Tutup preview"><X size={20}/></Dialog.Close></div><Dialog.Description>{project.summary || 'Ringkasan proyek akan tampil di sini.'}</Dialog.Description><ProjectGallery key={project.id} project={project} fallback={<ProjectArt project={project}/>}/>{project.videoUrl && <VideoPlayer url={project.videoUrl} title={project.title}/>}<div className="tags">{project.tags.map(tag => <span key={tag}>{tag}</span>)}</div><ProjectStory details={project.details.trim() || project.summary} preview/><div className="flex gap-3"><ExternalLink href={project.demoUrl} className="button button-primary">Live demo <ArrowUpRight size={16}/></ExternalLink><ExternalLink href={project.githubUrl} className="button">Source code <ArrowUpRight size={16}/></ExternalLink></div></Dialog.Content></Dialog.Portal></Dialog.Root>;
}
