# ProtoQA

`surveys.txt` has all the questions of [ProtoQA](https://github.com/iesl/protoqa-data), so nobody has to download them
again. Most were copied from fan sites of Family Feud. The numbers are the original ones: how many of about 100 people
gave each answer.

Each question takes two lines, in the same format as `src/games/survey/surveys.ts`:

```
<id> <question>
<answer> <people> = <other ways to say it> | <answer> <people> | ...
```

The ids say where a question comes from: `train_q` and `dev-scraped_q` are from the fan sites, and `omission.q` are
questions that the authors left out. Those that start with `r` were asked by the authors, some without published
answers, so their second line is empty.

**Changed from the original:** the format, `|` and `=` in texts, and commas in the other ways to say an answer.

**Credit:** ProtoQA: A Question Answering Dataset for Prototypical Common-Sense Reasoning, by Michael Boratko, Xiang
Lorraine Li, Rajarshi Das, Tim O'Gorman, Dan Le and Andrew McCallum, 2020.
[Paper](https://arxiv.org/abs/2005.00771). License: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/).
