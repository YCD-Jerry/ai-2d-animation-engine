# AI 原生 2D 动画引擎（暂名“方寸”）· 调研与规划

人定意图，代码画每一帧：一个由人主导、AI 承担劳动的 2D 动画引擎。画面里的动作、脸、颜色和光全部由代码绘制，每一帧都是时间 t 的纯函数，所以不会像扩散模型那样逐帧走样。

当前状态（2026-12-11）：调研和规划已完成，引擎还没开始写。

## 文件

| 路径 | 内容 |
|---|---|
| `engine-plan.html` | 规划页（打开即看）：结论、本周三次额度、引擎分层、四套方案评分、工具地图、风险、术语 |
| `research/plan-final.json` | 经三位评委和两位怀疑派评审后的最终计划（规划页的数据源） |
| `research/plan-draft.json` | 评审前的草稿 |
| `research/proposals.json` | 四套独立方案：动效词典、角色表演、导演台、剪纸 |
| `research/judge-*.json` | 三位评委（可行性、质量与人味、AI 原生杠杆）的打分与意见 |
| `research/review-results.json` | 评审全文，含两位怀疑派（技术与许可、导演视角）的问题清单 |
| `research/research-results.json` | 八个方向的调研结果与核对更正 |
| `research/digest.json` | 调研摘要与 36 条更正 |
| `research/human-md-teardown-2026-12-10.md` | human-md.ai 动效拆解笔记 |
| `engine-plan.template.html`, `build_page.py` | 生成规划页的模板和脚本 |

重建规划页：

```
python -I build_page.py --plan research/plan-final.json --research research/research-results.json --first script,board,animatic,design,keys,inbetween,clean,paint,bg,comp,edit --out engine-plan.html
```

## 计划要点

- 本周只拍一部约 24 秒的剪纸短片，只建这部片用得到的东西。
- 第一次额度：先做意图访谈，再出灰模动态分镜和一张风格帧。
- 渲染用本机 Chrome 和 playwright-core：同一台机器上逐位确定。

## 未完成

- 九个调研方向中“专业软件”没有跑完。
- 代码引擎、动效词典、参考标杆三个方向没有经过怀疑派复核。
- 总审读和补漏轮没有跑。
