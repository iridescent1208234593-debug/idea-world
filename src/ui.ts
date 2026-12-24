import {
  Orbit,
  CalendarRange,
  GitBranch,
  Plus,
  Minus,
  Search,
  List,
  Maximize,
  Route,
  ArrowLeft,
  ArrowRight,
  X,
  ArrowUpRight,
  FileText,
  CodeXml,
  Download,
  Upload,
  ChevronRight,
  Check,
  Clock3,
  Waypoints,
  Link2,
  Pencil,
  Library,
  BookOpen,
  Copy,
  History,
  Network,
  Globe,
  Layers,
  Filter,
  Compass,
  CircleHelp,
  FilePlus2,
  Focus,
  MousePointer2,
  SlidersHorizontal,
  ArrowDown,
  ExternalLink,
  Undo2,
  Menu,
  MapPin,
  GitFork,
} from 'lucide'

const icons = {
  Orbit,
  CalendarRange,
  GitBranch,
  Plus,
  Minus,
  Search,
  List,
  Maximize,
  Route,
  ArrowLeft,
  ArrowRight,
  X,
  ArrowUpRight,
  FileText,
  CodeXml,
  Download,
  Upload,
  ChevronRight,
  Check,
  Clock3,
  Waypoints,
  Link2,
  Pencil,
  Library,
  BookOpen,
  Copy,
  History,
  Network,
  Globe,
  Layers,
  Filter,
  Compass,
  CircleHelp,
  FilePlus2,
  Focus,
  MousePointer2,
  SlidersHorizontal,
  ArrowDown,
  ExternalLink,
  Undo2,
  Menu,
  MapPin,
  GitFork,
}

export function icon(name: keyof typeof icons, size = 17) {
  const content = icons[name]
    .map(
      ([tag, attrs]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(attrs)
          .map(([k, v]) => k + '="' + v + '"')
          .join(' ') +
        '/>',
    )
    .join('')
  return `<svg class="icon" aria-hidden="true" width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${content}</svg>`
}
export function esc(value: unknown) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}
export function external(href: string, label: string, cl = '') {
  return `<a class="${cl}" ${cl === 'source' ? 'aria-label="源代码"' : ''} rel="noopener noreferrer" target="_blank" href="${esc(href)}">${label}</a>`
}
export function options(map: Record<string, string>, value?: string) {
  return Object.entries(map)
    .map(([k, v]) => `<option value="${esc(k)}" ${k === value ? 'selected' : ''}>${esc(v)}</option>`)
    .join('')
}
export function toast(message: string) {
  const box = document.querySelector<HTMLElement>('#notice')!
  box.textContent = message
  box.classList.add('show')
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => box.classList.remove('show'), 3800)
}
let toastTimer: number
