import type { EVM, XyzwSession } from ".";
import { isInCurrentWeek, sleep } from "@/utils/base";
import { gameLogger } from "@/utils/logger";
import { findAnswer } from "@/utils/studyQuestionsFromJSON";

export const StudyPlugin = ({ onSome, $emit }: EVM) => {
  onSome(
    ["study", "studyresp", "study_startgame", "study_startgameresp"],
    async (data: XyzwSession) => {
      gameLogger.verbose(`收到学习答题事件: ${data.tokenId}`, data);
      const { body, gameData, client } = data;
      if (!body) {
        return;
      }

      gameLogger.info("开始处理学习答题响应");
      // 获取题目列表和学习ID
      const questionList = body.questionList;
      const studyId = body.role?.study?.id;

      if (!questionList || !Array.isArray(questionList)) {
        gameLogger.error("未找到题目列表");
        return;
      }

      if (!studyId) {
        gameLogger.error("未找到学习ID");
        return;
      }
      gameLogger.info(`找到 ${questionList.length} 道题目，学习ID: ${studyId}`);
      // 更新答题状态
      gameData.value.studyStatus = {
        isAnswering: true,
        questionCount: questionList.length,
        answeredCount: 0,
        status: "answering",
        timestamp: Date.now(),
      };
      try {
        // 遍历题目并回答
        for (let i = 0; i < questionList.length; i++) {
          const question = questionList[i];
          const questionText = question.question;
          const questionId = question.id;

          gameLogger.debug(
            `题目 ${i + 1}: ${questionText.substring(0, 20)}...`,
          );

          // 查找答案（异步）
          let answer = await findAnswer(questionText);

          if (answer === null) {
            answer = 1;
            gameLogger.verbose(`未找到匹配答案，使用默认答案: ${answer}`);
          } else {
            gameLogger.debug(`找到答案: ${answer}`);
          }

          // 发送答案
          try {
            client?.send("study_answer", {
              id: studyId,
              option: [answer],
              questionId: [questionId],
            });
            gameLogger.verbose(`已提交题目 ${i + 1} 的答案: ${answer}`);
          } catch (error) {
            gameLogger.error(`提交答案失败 (题目 ${i + 1}):`, error);
          }

          // 更新已回答题目数量
          gameData.value.studyStatus.answeredCount = i + 1;

          // 添加短暂延迟，避免请求过快
          if (i < questionList.length - 1) {
            await sleep(300);
          }
        }
        // 延迟1500ms后领取奖励
        await sleep(1500);
        $emit.emit("I-study-week-forward", data);
      } catch (error) {
        gameLogger.error("处理学习答题响应失败:", error);
      }
    },
  );
  //
  onSome(["I-study"], (data: XyzwSession) => {
    const { body, gameData } = data;
    const maxCorrectNum = body.role.study.maxCorrectNum;
    const beginTime = body.role.study.beginTime;
    const isStudyCompleted =
      maxCorrectNum >= 10 && isInCurrentWeek(beginTime * 1000);

    // 更新答题完成状态
    if (!gameData.value.studyStatus) {
      gameData.value.studyStatus = {};
    }
    gameData.value.studyStatus.thisWeek = isStudyCompleted;
    gameData.value.studyStatus.isCompleted = isStudyCompleted;
    gameData.value.studyStatus.maxCorrectNum = maxCorrectNum;

    gameLogger.info(
      `答题状态更新: maxCorrectNum=${maxCorrectNum}, 完成状态=${isStudyCompleted}`,
    );
  });
  //
  onSome(["I-study-week-forward"], async (data: XyzwSession) => {
    gameLogger.info("开始领取答题奖励");
    const { gameData, client } = data;
    // 更新状态为正在领取奖励
    gameData.value.studyStatus.status = "claiming_rewards";
    // 先读一次已领状态（role.study.taskComplete），只领没领的档位，且每条都等回包：
    // 原来“1~10 连发不等回包”在实测里会出现只领到前几档、其余要手动补（2026-12-07 修）
    let done: Record<string, string> | null = null;
    try {
      const info: any = await client?.sendWithPromise(
        "role_getroleinfo",
        {},
        12000,
      );
      done = info?.role?.study?.taskComplete || null;
    } catch (error) {
      gameLogger.warn("读取领奖状态失败，回退成逐档尝试");
    }
    let sent = 0;
    let got = 0;
    for (let rewardId = 1; rewardId <= 10; rewardId++) {
      if (done && done[String(rewardId)] === "claimed") continue;
      sent++;
      try {
        const res: any = await client?.sendWithPromise(
          "study_claimreward",
          { rewardId },
          8000,
        );
        const items = Array.isArray(res?.reward) ? res.reward : [];
        if (items.length) {
          got++;
          gameLogger.info(
            `领奖 ${rewardId} 档: ${items
              .map((r: any) => `${r.itemId}x${r.value}`)
              .join(",")}`,
          );
        }
      } catch (error: any) {
        const msg = String(error?.message || error);
        if (!/3100060/.test(msg))
          gameLogger.error(`领奖 ${rewardId} 档失败: ${msg.slice(0, 60)}`);
      }
      await sleep(300);
    }

    gameLogger.info(
      done
        ? `一键答题完成！领奖确认 ${got}/${sent} 档（已领跳过 ${10 - sent} 档）`
        : `一键答题完成！领奖确认 ${got}/${sent} 档`,
    );

    // 更新状态为完成
    gameData.value.studyStatus.status = "completed";

    // 3秒后重置状态
    await new Promise((resolve) => setTimeout(resolve, 1000));
    gameData.value.studyStatus = {
      isAnswering: false,
      questionCount: 0,
      answeredCount: 0,
      status: "",
      timestamp: null,
    };

    // 1秒后更新游戏数据
    try {
      // client?.send('role_getroleinfo', {})
      client?.debounceSend("role_getroleinfo", {});
      gameLogger.debug("已请求更新角色信息");
    } catch (error) {
      gameLogger.error("请求角色信息更新失败:", error);
    }
  });
};
