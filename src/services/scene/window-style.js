function text(value) {
  return String(value).replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
}

// WDP Window 从左上角定位，Y 向上为正。自包含页面无需渲染机回访开发机。
function windowStyle(size, offset, content) {
  const html = `<!doctype html><html lang="zh-CN"><meta charset="utf-8">${content}</html>`
  return { url: `data:text/html;charset=utf-8,${encodeURIComponent(html)}`, size, offset }
}

export function personWindowStyle({ name, role, building, place }, onFloor) {
  const width = building ? 300 : 220
  const height = building ? 128 : 104
  const offset = [-width / 2, onFloor ? -52 : height + 44]
  return windowStyle([width, height], offset, `
    <style>
      body{margin:0;overflow:hidden;font:17px/24px "Microsoft YaHei",sans-serif;color:#d5edff}
      main{position:absolute;left:0;right:0;${onFloor ? 'top' : 'bottom'}:10px;padding:10px 15px 11px;
        border:1px solid #58cdec;border-radius:14px;background:linear-gradient(120deg,#103853,#081b36 80%)}
      main:after{content:"";position:absolute;left:50%;${onFloor ? 'top' : 'bottom'}:-10px;
        transform:translateX(-50%);border:10px solid transparent;border-${onFloor ? 'top' : 'bottom'}:0;
        border-${onFloor ? 'bottom' : 'top'}:10px solid #58cdec}
      header{display:flex;align-items:center;justify-content:space-between;color:white;
        font-size:23px;font-weight:bold;line-height:32px;margin-bottom:7px}
      small{font-size:15px;line-height:24px;padding:0 11px;border-radius:14px;
        background:#10465b;color:#7bf7ec;border:1px solid #27758a}
      section{display:flex;align-items:flex-start;border-top:1px solid #28516c;padding-top:6px}
      svg{flex:none;margin:2px 6px 0 0;color:#66dffa}
      span{flex:none;color:#82c4df;margin-right:9px}
    </style>
    <main>
      <header>${text(name)}<small>${text(role)}</small></header>
      <section>
        <svg width="18" height="20" viewBox="0 0 20 22" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M10 20S2.5 13 2.5 9a7.5 7.5 0 1 1 15 0C17.5 13 10 20 10 20Z"/><circle cx="10" cy="9" r="2.5"/>
        </svg>
        <span>${building ? '室内' : '室外'}</span><div>${text(place)}</div>
      </section>
    </main>`)
}

export function splitWindowStyle(floor, right) {
  const width = 144
  return windowStyle([width, 44], [right ? 22 : -22 - width, 42], `
    <style>
      body{margin:0;overflow:hidden;font:bold 18px/40px "Microsoft YaHei",sans-serif;color:white}
      main{display:flex;align-items:center;justify-content:space-evenly;box-sizing:border-box;height:100vh;border:1px solid #60dcff;
        border-radius:22px;background:linear-gradient(120deg,#134965,#081d39);cursor:pointer}
      main:hover{background:#13587b;border-color:#a3f4ff}
      b{color:#83f6ed;font-size:17px}
      i{width:7px;height:7px;transform:rotate(45deg);border:solid #83f6ed;border-width:2px 2px 0 0}
    </style>
    <main>
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#82edff" stroke-width="2" stroke-linejoin="round">
        <path d="m2 7 10-5 10 5-10 5Z M2 12l10 5 10-5 M2 17l10 5 10-5"/>
      </svg>
      拆楼<b>${text(floor)}F</b><i></i>
    </main>`)
}

export function deviceWindowStyle({ name, type, code, status, hours, location }) {
  const width = 204
  const height = 148
  return windowStyle([width, height], [-width / 2, height], `
    <style>
      body{margin:0;overflow:hidden;font:13px/22px "Microsoft YaHei",sans-serif;color:#9ac5df}
      main{padding:8px 12px;border:1px solid #42dfff;border-radius:9px;background:linear-gradient(135deg,#103e63,#051b32)}
      header,div{display:flex;align-items:center;justify-content:space-between}
      header{color:white;font-size:16px;font-weight:bold;line-height:28px;border-bottom:1px solid #295577;margin-bottom:4px}
      small{font-size:12px;color:${status === '在线' ? '#64f6cf' : '#ffd36b'}}
      b{color:#e5f7ff;font-weight:500}
      main:after{content:"";position:absolute;left:50%;bottom:0;transform:translateX(-50%);
        border:7px solid transparent;border-top:9px solid #42dfff;border-bottom:0}
    </style>
    <main>
      <header>${text(name)}<small>${text(status)}</small></header>
      <div>设备类型<b>${text(type)}</b></div>
      <div>设备编号<b>${text(code)}</b></div>
      <div>今日运行<b>${text(hours)}</b></div>
      <div>所属位置<b>${text(location)}</b></div>
    </main>`)
}
