(function () {
  const profiles = [
    {
      quote: '我为接下来的时间，重新作了一次决定。',
      story: '电脑合了一半，你又掀开，把没查到的那张图记进备忘录。底下是前几天的“{first}”，上面是今晚的“{last}”。你本来想写「明天补完」，停了两秒，改成「回来之后先问谁拍的」。',
      reflection: [
        '我刚才还在想，今晚一定要把所有东西弄完。不然那份报告写开头干什么？',
        '现在我只想明天先问到那张图的出处。别的等有人回了再说。还有，问题就记一条，别又给自己列满一屏。'
      ],
      picks: ['priority', 'boundary', 'check', 'rest', 'split']
    },
    {
      quote: '提前走的一小步，在最后一天接住了我。',
      story: '提交页弹出来的时候，你还捏着那张折过两道的纸。找“{first}”的记录时，正好翻出了“{last}”那晚用过的页角。笔没合盖，在桌面上留了一个小蓝点。',
      reflection: [
        '我以前不太愿意写一半的东西。保存的时候看着乱，下次打开也嫌烦。结果今晚找了半天，反而是那几句没写完的话能接着用。',
        '下次给草稿起个能搜出来的名字。也许就写日期和那件事，肯定比「最终版新」好找。'
      ],
      picks: ['outline', 'review', 'check', 'partner']
    },
    {
      quote: '我们说清了各自能做什么，也一起完成了更多。',
      story: '陈屿在分工表下面发了个「齐了」，过了半分钟又补一句「胶呢」。你往上找，“{last}”那一页还留着；“{first}”下面也有人接。你把位置发给他，然后把群免打扰打开了。',
      reflection: [
        '我说只接一部分的时候，还以为他会觉得我在推活。后来他问的是文件放哪儿，一句别的都没说。',
        '早知道可以直接说「五点给你照片，文字找小田」，我就不用对着输入框改那么多遍。'
      ],
      picks: ['split']
    },
    {
      quote: '这一周，有些时间留给了彼此。',
      story: '聊天列表上又跳出来一个红点。你往上翻了一点，想起“{first}”，又想起“{last}”。有人问你几点有空。你差点回「随时」，打开课表看了看，还是给了一个具体时间。',
      reflection: [
        '我有时候觉得说实话会扫兴。比如「我现在走不开」，怎么打出来都像在拒绝人。后来发现我多说一句什么时候有空，对方还真会记住。',
        '下次要是想见人就先问。要约晚饭就给个时间，别说「到时候再看」，说完自己先把这事忘了。'
      ],
      picks: ['listen', 'partner', 'repair', 'coop', 'split']
    },
    {
      quote: '这一周留下了线索，下一周继续试。',
      story: '桌上的杯子已经凉了。你在备忘录里翻到“{first}”，最底下刚记的是“{last}”。有几件事没按计划来，星期五还是过完了。你把杯子拿去洗，电脑先留在那儿。',
      reflection: [
        '这周有几次我在忙的时候，一直惦记着另一件事。真轮到那件事，又忍不住看消息。',
        '下周挑一件试试吧。先找半小时，试试做的时候把手机反扣过来。要是实在没忍住，至少看看我到底在等谁回。'
      ],
      picks: []
    }
  ];

  const reportDetail = [
    '报告保留为草稿。你已发送情况说明和后续计划，是否获准补交留待后续。',
    '你已提交核心版报告，并附上待完善说明。',
    '你已将整理、核对后的完整报告提交到课程平台。'
  ];

  function content(state) {
    if (state.battle?.result === 'failed') {
      return {
        title: 'ddl之敌',
        theme: profiles.length,
        quote: '纸团怪赢了这一回合。下次我先写下第一行。',
        story: '纸团怪还站在台灯底下，你收起笔，结束了这次挑战。手账上有开战前留下的准备，也有刚才没来得及躲开的那一击。你给下周圈出一小段空闲，想试试把第一行提早写完。',
        reflection: ['我想回看这周哪一件事值得早一点开始。', '下次把任务摊开时，我先给一个可以独立完成的小步骤留出时间。'],
        notes: [state.history[0].note, '结束纸团怪挑战']
      };
    }
    const profile = profiles[state.outcome];
    const preferred = profile.picks
      .map(record => state.history.find(entry => entry.record === record))
      .filter(Boolean);
    const finalEntry = state.history.at(-1);
    const first = preferred[0] || state.history[0];
    const last = state.outcome === 2
      ? state.history.find(entry => entry.record === 'polish' || entry.record === 'coop' || entry.record === 'host') || finalEntry
      : state.outcome === 3
        ? preferred[1] || state.history.find(entry => entry !== first && entry.record === 'spark') || finalEntry
        : finalEntry;
    const second = last === first ? state.history.find(entry => entry !== first) : last;
    const fill = line => line.replace('{first}', first.note).replace('{last}', second.note);
    return { title: window.GameRules.endings[state.outcome], theme: state.outcome, quote: profile.quote, story: fill(profile.story), reflection: profile.reflection.map(fill), notes: [first.note, second.note] };
  }
  window.GameEndings = { content, reportDetail };
})();
