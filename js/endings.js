(function () {
  const profiles = [
    {
      quote: '我为接下来的时间，重新作了一次决定。',
      story: '你把桌面上的材料分成今晚能处理和以后要补查的两叠。手账上还留着“{first}”的记录，此刻又多了一条“{last}”。合上电脑以后，你把没解决的问题留在清单上，也给接下来的一步留出一个具体时段。',
      reflection: [
        '回看“{first}”，当时的安排留下了可用的东西。到“{last}”，你根据剩余时间重新决定先做什么。',
        '反求诸己可以从可控的动作开始。下次再遇到一团乱的任务，试着先写下一条你能亲自核对的问题，再定个开始时间。'
      ],
      picks: ['priority', 'boundary', 'check', 'rest', 'split']
    },
    {
      quote: '提前走的一小步，在最后一天接住了我。',
      story: '提交之后，你翻到本周写过的几页纸。“{first}”曾经只是日程里的一格，今晚整理报告时，那段时间已经成了可以回头找的东西。你又记下“{last}”，在旁边留了空行，准备日后还用这种方式记录自己弄懂的事。',
      reflection: [
        '“{first}”这样的小段投入值得回看。真正留下来的，是在“{last}”时仍能调出来的判断和做法。',
        '下一次遇到难讲清的内容，可以先自己写几行，再用例题、材料或同学的反馈检查。一页提纲或一个经得起核对的解释，都是持续投入的痕迹。'
      ],
      picks: ['outline', 'review', 'check', 'partner']
    },
    {
      quote: '我们说清了各自能做什么，也一起完成了更多。',
      story: '你翻回本周的活动分工表，发现那条“{first}”下面，每一部分都找得到接手的人。手账里还有“{last}”这一笔。想到下次筹备，你又抄下自己当时说清范围的那句话，准备在大家刚开始分工时就拿出来用。',
      reflection: [
        '在“{first}”的时候，你把能承担的范围说清楚了，别人也能按自己的情况接手。',
        '再回看“{last}”，看看是哪一句沟通让事情往前走。利己达人可以落实在这种分工里：守住自己的时间，同时说清别人能从你这里接到什么。'
      ],
      picks: ['split']
    },
    {
      quote: '这一周，有些时间留给了彼此。',
      story: '周末前，你把消息列表翻了一遍，又看见记在手账里的“{first}”和“{last}”。一条消息发出去的时候只占几分钟，有些话却让你多知道了一点别人的处境。你在下周的日程上留了个小空格，等合适的时候再约。',
      reflection: [
        '想想“{first}”时，你是怎么给对方留出回应空间的。回看“{last}”，想想哪句话帮你们了解了彼此的安排。',
        '维系关系可以从一次说得明白的邀请开始。问问对方什么时候方便，也说出自己的空闲时间，看看哪段时间两个人都方便。'
      ],
      picks: ['listen', 'partner', 'repair', 'coop', 'split']
    },
    {
      quote: '这一周留下了线索，下一周继续试。',
      story: '你合上电脑，在手账空白处写了两笔：“{first}”和“{last}”。写完才发现，它们各自占了几小时，也各自留下一个可以追问的问题。你没急着把整周归纳成一句话，只在下周的空白里圈出一小段时间，准备试一次新安排。',
      reflection: [
        '先回到两件发生过的事：“{first}”和“{last}”。想一想各自花了多久，哪一段时间用得合适，哪一段需要重新安排。',
        '下周只挑一件事试试。给它定个时段，做完后记一行实际发生的情况。下一次取舍时，你就多了一条经验。'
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
