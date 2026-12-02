(function () {
  const ink = '#26344b';
  const font = '"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", system-ui, sans-serif';
  const palettes = [
    ['#dcece5', '#34796f', '#edba70'],
    ['#f6e7b9', '#926025', '#e6a443'],
    ['#f7dfc6', '#a05232', '#e49856'],
    ['#f8e0db', '#9c5249', '#e38979'],
    ['#ede4f5', '#69578e', '#e9aa69'],
    ['#eddfd9', '#8b4b4c', '#d9a578']
  ];
  function rect(ctx, x, y, w, h, fill, radius = 0, stroke) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 2; ctx.stroke(); }
  }
  function path(ctx, points, stroke, width = 2, fill) {
    ctx.beginPath();
    points.forEach(([x, y], index) => index ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
    if (fill) { ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
  }
  function circle(ctx, x, y, radius, fill) {
    ctx.beginPath(); ctx.arc(x, y, radius, 0, Math.PI * 2); ctx.fillStyle = fill; ctx.fill();
  }
  function notebook(ctx, x, y, accent) {
    rect(ctx, x + 6, y + 6, 178, 116, '#28384c40', 7);
    rect(ctx, x, y, 178, 116, '#fcf5de', 7, ink);
    path(ctx, [[x + 89, y + 5], [x + 89, y + 111]], '#8e927e');
    for (const offset of [0, 87]) {
      for (let i = 0; i < 5; i++) {
        const row = y + 33 + i * 13;
        path(ctx, [[x + 15 + offset, row], [x + 74 + offset, row]], '#b2af96', 1);
      }
    }
    path(ctx, [[x + 105, y + 30], [x + 110, y + 36], [x + 126, y + 22]], accent, 4);
  }
  function lamp(ctx, x, y, accent) {
    path(ctx, [[x + 85, y + 120], [x + 113, y + 46], [x + 74, y + 20]], ink, 7);
    rect(ctx, x + 63, y + 119, 64, 10, ink, 4);
    path(ctx, [[x + 30, y + 71], [x + 46, y + 24], [x + 76, y + 15], [x + 108, y + 44]], ink, 2, accent);
    path(ctx, [[x + 31, y + 73], [x + 107, y + 45], [x + 127, y + 122], [x - 12, y + 122]], null, 0, '#ffe1955a');
  }
  function illustration(ctx, theme) {
    const [, accent, warm] = palettes[theme];
    rect(ctx, 0, 0, 448, 154, palettes[theme][0], 13);
    circle(ctx, 370, 48, 32, warm + '9c');
    path(ctx, [[25,129],[423,129]], accent + '70', 1);
    if (theme === 0) {
      rect(ctx, 133, 26, 186, 95, '#fcf6e7', 8, accent);
      rect(ctx, 133, 26, 186, 27, accent, [8,8,0,0]);
      for (const offset of [0, 32, 64, 96, 128]) {
        rect(ctx, 151 + offset, 64, 22, 15, '#c8dfd5', 3);
        rect(ctx, 151 + offset, 89, 22, 15, '#c8dfd5', 3);
      }
      path(ctx, [[221,90],[227,97],[244,81]], accent, 4);
      path(ctx, [[281,98],[304,75]], warm, 7);
    } else if (theme === 1) {
      ctx.save();
      ctx.translate(92, 65); ctx.scale(.59,.59); notebook(ctx,0,0,accent);
      ctx.restore();
      lamp(ctx, 236, 0, warm);
    } else if (theme === 2) {
      rect(ctx, 101, 19, 248, 102, '#fdf4e4', 6, accent);
      for (const [x, y, color] of [[125,35,'#efb06e'],[194,51,'#f2d69a'],[263,33,'#d9dfb2']]) {
        rect(ctx, x, y, 55, 48, color, 2);
        circle(ctx, x + 28, y + 7, 3, accent);
        path(ctx, [[x+9,y+24],[x+44,y+24]], accent, 1);
        path(ctx, [[x+9,y+32],[x+30,y+32]], accent, 1);
      }
    } else if (theme === 3) {
      rect(ctx, 112, 80, 215, 13, accent, 4);
      rect(ctx, 108, 99, 224, 9, accent, 3);
      path(ctx, [[136,93],[131,127]], ink, 5);
      path(ctx, [[301,93],[307,127]], ink, 5);
      rect(ctx, 121, 27, 89, 35, '#fff7e9', 9, accent);
      rect(ctx, 224, 17, 89, 35, '#fff7e9', 9, accent);
      path(ctx, [[142,61],[144,71],[154,61]], accent, 2, '#fff7e9');
      path(ctx, [[273,50],[284,61],[294,51]], accent, 2, '#fff7e9');
      for (const x of [149,167,185,248,266,284]) circle(ctx,x,x<200?44:34,2.4,accent);
    } else {
      ctx.save();
      ctx.translate(121, 35); ctx.rotate(-.085); ctx.scale(1.05,.76); notebook(ctx,0,0,accent);
      ctx.restore();
      for (const [x,y] of [[343,21],[410,39],[419,75],[341,80]]) path(ctx, [[x,y],[x-8,y-5]], warm, 2);
    }
  }

  function wrapped(ctx, value, x, y, width, lineHeight) {
    let line = '';
    for (const char of value) {
      if (line && ctx.measureText(line + char).width > width) {
        ctx.fillText(line, x, y);
        y += lineHeight;
        line = '';
      }
      line += char;
    }
    ctx.fillText(line, x, y);
    return y + lineHeight;
  }

  function poster(canvas, state, content) {
    const rules = window.GameRules;
    const theme = content.theme;
    const [tint, accent] = palettes[theme];
    canvas.width = 1040;
    canvas.height = 1400;
    const ctx = canvas.getContext('2d');
    ctx.scale(2, 2);
    rect(ctx, 0,0,520,700,tint);
    rect(ctx, 18,18,484,664,'#fffaf0',17,accent);
    ctx.save(); ctx.translate(36,36); illustration(ctx,theme); ctx.restore();
    ctx.fillStyle = accent;
    ctx.font = '750 19px ' + font;
    ctx.fillText('周日 23:59', 39, 224);
    ctx.fillStyle = ink;
    ctx.font = '850 49px ' + font;
    ctx.fillText(content.title, 36, 287);
    ctx.font = '600 21px ' + font;
    const pause = content.quote.indexOf('，');
    if (ctx.measureText(content.quote).width > 432 && pause >= 0) {
      wrapped(ctx, content.quote.slice(0, pause + 1), 39, 328, 432, 30);
      wrapped(ctx, content.quote.slice(pause + 1), 39, 358, 432, 30);
    } else {
      wrapped(ctx, content.quote, 39, 328, 432, 30);
    }
    rect(ctx, 37,384,446,47,tint,8);
    ctx.fillStyle = ink;
    ctx.font = '750 19px ' + font;
    ctx.fillText('报告结果  ·  ' + rules.reports[state.ddl.report], 51, 415);
    for(let i=0; i<4; i++) {
      const x = 40 + i * 113;
      ctx.fillStyle = ink;
      ctx.font = '500 16px ' + font;
      ctx.fillText(rules.labels[i], x, 463);
      ctx.font = '800 28px ' + font;
      ctx.fillText(String(state.stats[i]), x, 501);
      rect(ctx,x,513,88,5,tint,2);
      if (state.stats[i]) rect(ctx,x,513,88*state.stats[i]/20,5,accent,2);
    }
    ctx.fillStyle = ink;
    ctx.font = '750 17px ' + font;
    ctx.fillText('手账里的两条记录', 40, 560);
    ctx.font = '500 18px ' + font;
    let y = 596;
    for (const note of content.notes) {
      circle(ctx,45,y-6,3.5,accent);
      ctx.fillStyle = ink;
      y = wrapped(ctx,note,59,y,411,24) + 12;
    }
  }
  window.GameArt = { poster };
})();
