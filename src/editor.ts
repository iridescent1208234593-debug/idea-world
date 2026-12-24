import { type Change, type Draft, issueBody, issueUrl } from './contributions'
import type { Atlas, Idea, Domain, Kind, Relation, Evidence } from './model'
import { topic, kinds, references, relations } from './catalog'
import { esc, icon, options, external } from './ui'

export const verbs = {
  create: '新建点子',
  revise: '修订点子',
  link: '关联点子',
  evidence: '补充证据',
  fork: '分叉方案',
}
export const domainLabels = Object.fromEntries(Object.entries(topic).map(([key, t]) => [key, t.label]))

export function heading(text: string) {
  return `<div class="dialog-head"><h2>${esc(text)}</h2><button data-do="close-modal" class="square" aria-label="关闭弹窗">${icon('X', 20)}</button></div>`
}
function input(label: string, name: string, value = '', placeholder = '', limit = 80, required = true) {
  return `<label>${label}<input name="${name}" value="${esc(value)}" maxlength="${limit}" ${required ? 'required' : ''} placeholder="${esc(placeholder)}"></label>`
}
function area(label: string, name: string, value = '', placeholder = '') {
  return `<label>${label}<textarea required name="${name}" maxlength="1200" rows="2" placeholder="${esc(placeholder)}">${esc(value)}</textarea></label>`
}
export function nodeOptions(atlas: Atlas, id?: string, except?: string) {
  return atlas.nodes
    .filter((n) => n.id !== except)
    .map(
      (n) =>
        `<option value="${n.id}" ${id === n.id ? 'selected' : ''}>${topic[n.domain].label} · ${esc(n.title)}</option>`,
    )
    .join('')
}

export function editor(action: Draft['action'], atlas: Atlas, current?: Idea, domain?: Domain) {
  const id = current?.id,
    revise = action === 'revise' ? current : undefined
  const group =
    action === 'evidence' || action === 'fork'
      ? `
   <details class="picker" open>
     <summary>${action === 'fork' ? '从哪些点子分叉' : '证据关联哪些点子'} <small>可多选</small></summary>
     <div>${atlas.nodes
       .slice()
       .sort((a, b) => Number(b.id === id) - Number(a.id === id))
       .map(
         (n) =>
           `<label><input type="checkbox" name="targets" value="${n.id}" ${n.id === id ? 'checked' : ''}><span>${esc(n.title)}</span><small>${topic[n.domain].label}</small></label>`,
       )
       .join('')}</div>
   </details>`
      : ''
  let fields = ''
  if (action === 'link') {
    fields = `<div class="pair"><label>「${esc(current?.title)}」与其他点子的关系<select name="type">${options(relations, 'related_to')}</select></label>
   <label>目标点子<select name="to">${nodeOptions(atlas, undefined, id)}</select></label></div>
   ${area('关联理由', 'reason', '', '说明方向、共同条件或可替代的部分')}`
  } else if (action === 'evidence') {
    fields = `${input('资料或实验名称', 'title', '', '记录正向结果，也欢迎反例和失败')}
     <label>来源链接<input type="url" name="url" required maxlength="2048" placeholder="https://…"></label>
     <div class="pair"><label>证据类型<select name="kind">${options(references)}</select></label>
     ${input('来源许可（选填）', 'license', '', '未知，仅引用', 120, false)}</div>
     ${area('结果与局限', 'note', '', '它支持或反驳了什么？在哪些条件下成立？')}`
  } else {
    fields = `${input('点子名称', 'title', revise?.title, '用一句短标题说清想法')}
     <div class="pair"><label>领域<select name="domain">${options(domainLabels, current?.domain || domain || 'knowledge')}</select></label>
     <label>类型<select name="kind" id="idea-kind">${options(kinds, revise?.kind || 'method')}</select></label></div>
     <label id="year-row" ${revise?.kind === 'milestone' ? '' : 'hidden'}>年份<input type="number" step="1" name="year" min="-4600000000" max="9999" value="${revise?.year ?? ''}" ${revise?.kind === 'milestone' ? 'required' : ''}></label>
     ${area('构想', 'summary', revise?.summary, action === 'fork' ? '你想换一种什么做法？' : '想改变什么，谁会受益？')}
     ${area('待验证问题', 'question', revise?.question ?? current?.question, '还有哪个关键条件不确定？')}
     ${area('最小验证步骤', 'test', revise?.test, '用什么方法和指标判断是否有效？')}
     ${input('关键词（选填）', 'tags', revise?.tags.join('，'), '用逗号分隔，可加入英文检索词', 840, false)}
     ${action === 'revise' ? area('修订理由', 'reason', '', '这次更新解决了什么问题？') : ''}`
  }
  return `${heading(verbs[action])}<form id="edit" data-action="${action}" data-target="${id ?? ''}">
  <div class="fields">${group}${fields}${input('署名（选填）', 'author', '', '匿名', 80, false)}
  <p class="hint">记录仅保存在当前浏览器。可到「我的贡献」导出或预览 GitHub 提案。</p></div>
  <footer><span role="alert"></span><button class="ghost" type="button" data-do="close-modal">取消</button><button class="primary" type="submit">${icon('Check')}保存到本地</button></footer></form>`
}

export function toDraft(form: HTMLFormElement): Draft {
  const data = new FormData(form)
  const field = (name: string) => String(data.get(name) ?? '').trim()
  const author = field('author'),
    targets = data.getAll('targets').map(String)
  const action = form.dataset.action as Draft['action'],
    target = form.dataset.target!
  if (action === 'link')
    return {
      action,
      author,
      edge: { from: target, to: field('to'), type: field('type') as Relation, reason: field('reason') },
    }
  if (action === 'evidence')
    return {
      action,
      author,
      evidence: {
        targets,
        title: field('title'),
        url: field('url'),
        kind: field('kind') as Evidence['kind'],
        license: field('license'),
        note: field('note'),
      },
    }
  const idea: Omit<Idea, 'id'> = {
    title: field('title'),
    domain: field('domain') as Domain,
    kind: field('kind') as Kind,
    summary: field('summary'),
    question: field('question'),
    test: field('test'),
    tags: field('tags')
      .split(/[,，]/)
      .map((t) => t.trim())
      .filter(Boolean),
  }
  if (idea.kind === 'milestone') idea.year = Number(field('year'))
  if (action === 'revise') return { action, author, target, idea, reason: field('reason') }
  return { action, author, idea, parents: targets }
}

export function preview(c: Change, atlas: Atlas) {
  const url = issueUrl(c, atlas)
  return `${heading('贡献提案预览')}<p class="hint">打开 GitHub 会将${new URL(url).searchParams.has('body') ? '下方内容' : '标题（正文较长，请先复制正文）'}传给 GitHub。请先核对授权与隐私，最后在 GitHub 确认提交。</p>
 <textarea readonly id="body">${esc(issueBody(c, atlas))}</textarea>
 <footer><button data-do="copy" class="ghost">${icon('Copy')}复制正文</button>
 ${external(url, '在 GitHub 填写' + icon('ArrowUpRight'), 'primary')}</footer>`
}
