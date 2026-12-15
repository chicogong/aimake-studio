export const knowledgeNoteTemplates = [
  {
    id: 'source-check',
    title: '来源核验',
    purpose: '核对一句打算引用的话，留下读者能打开的原始证据。',
    body: '## 待核验的说法\n\n\n## 原始证据\n\n- 原文链接或本地来源：\n- 关键引文与位置：\n\n## 核验结论\n\n- 已确认：\n- 仍待确认：',
  },
  {
    id: 'topic-brief',
    title: '主题综述',
    purpose: '把多份材料放在一起，从共同结论、分歧和适用范围组织选题。',
    body: '## 想回答的问题\n\n\n## 多份来源一致的发现\n\n\n## 分歧与适用范围\n\n\n## 可引用的材料\n\n- ',
  },
  {
    id: 'ongoing',
    title: '持续跟踪',
    purpose: '跟踪会变化的事情，把已经发生的事实和下一次要核实的进展分开记录。',
    body: '## 当前已知\n\n\n## 时间线\n\n| 日期 | 事件 | 来源 |\n| --- | --- | --- |\n|  |  |  |\n\n## 下一次核查\n\n- 要追踪的问题：\n- 更新依据：',
  },
] as const;
