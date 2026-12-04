import { isDungeonOpen, merchantConfig } from "@/utils/dreamConstants";

/**
 * 宝库、梦境类任务
 * 包含: batchbaoku13, batchbaoku45, batchmengjing, batchBuyDreamItems
 */

/**
 * 创建宝库、梦境类任务执行器
 * @param {object} deps - 依赖项
 * @returns {object} 任务函数集合
 */
export function createTasksDungeon(deps) {
  const {
    selectedTokens,
    tokens,
    tokenStatus,
    isRunning,
    shouldStop,
    ensureConnection,
    releaseConnectionSlot,
    connectionQueue,
    batchSettings,
    tokenStore,
    addLog,
    message,
    currentRunningTokenId,
  } = deps;

  /**
   * 一键宝库前3层
   */
  const batchbaoku13 = async () => {
    if (selectedTokens.value.length === 0) return;
    isRunning.value = true;
    shouldStop.value = false;

    selectedTokens.value.forEach((id) => {
      tokenStatus.value[id] = "waiting";
    });

    const taskPromises = selectedTokens.value.map(async (tokenId) => {
      if (shouldStop.value) return;
      tokenStatus.value[tokenId] = "running";
      const token = tokens.value.find((t) => t.id === tokenId);
      try {
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== 开始一键宝库: ${token.name} ===`,
          type: "info",
        });
        await ensureConnection(tokenId);
        const bosstowerinfo = await tokenStore.sendMessageWithPromise(
          tokenId,
          "bosstower_getinfo",
          {},
        );
        const towerId = bosstowerinfo.bossTower.towerId;
        if (towerId >= 1 && towerId <= 3) {
          for (let i = 0; i < 2; i++) {
            if (shouldStop.value) break;
            await tokenStore.sendMessageWithPromise(
              tokenId,
              "bosstower_startboss",
              {},
            );
            await new Promise((r) => setTimeout(r, 500));
          }
          for (let i = 0; i < 9; i++) {
            if (shouldStop.value) break;
            await tokenStore.sendMessageWithPromise(
              tokenId,
              "bosstower_startbox",
              {},
            );
            await new Promise((r) => setTimeout(r, 500));
          }
        }
        tokenStatus.value[tokenId] = "completed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== ${token.name} 宝库战斗已完成，请上线手动领取奖励 ===`,
          type: "success",
        });
      } catch (error) {
        console.error(error);
        tokenStatus.value[tokenId] = "failed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 宝库战斗失败: ${error.message || "未知错误"}`,
          type: "error",
        });
      } finally {
        tokenStore.closeWebSocketConnection(tokenId);
        releaseConnectionSlot();
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 连接已关闭  (队列: ${connectionQueue.active}/${batchSettings.maxActive})`,
          type: "info",
        });
      }
    });

    await Promise.all(taskPromises);
    isRunning.value = false;
    currentRunningTokenId.value = null;
    message.success("批量宝库结束");
  };

  /**
   * 一键宝库4,5层
   */
  const batchbaoku45 = async () => {
    if (selectedTokens.value.length === 0) return;
    isRunning.value = true;
    shouldStop.value = false;

    selectedTokens.value.forEach((id) => {
      tokenStatus.value[id] = "waiting";
    });

    const taskPromises = selectedTokens.value.map(async (tokenId) => {
      if (shouldStop.value) return;
      tokenStatus.value[tokenId] = "running";
      const token = tokens.value.find((t) => t.id === tokenId);
      try {
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== 开始一键宝库: ${token.name} ===`,
          type: "info",
        });
        await ensureConnection(tokenId);
        const bosstowerinfo = await tokenStore.sendMessageWithPromise(
          tokenId,
          "bosstower_getinfo",
          {},
        );
        const towerId = bosstowerinfo.bossTower.towerId;
        if (towerId >= 4 && towerId <= 5) {
          for (let i = 0; i < 2; i++) {
            if (shouldStop.value) break;
            await tokenStore.sendMessageWithPromise(
              tokenId,
              "bosstower_startboss",
              {},
            );
            await new Promise((r) => setTimeout(r, 500));
          }
        }
        tokenStatus.value[tokenId] = "completed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== ${token.name} 宝库战斗已完成 ===`,
          type: "success",
        });
      } catch (error) {
        console.error(error);
        tokenStatus.value[tokenId] = "failed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 宝库战斗失败: ${error.message || "未知错误"}`,
          type: "error",
        });
      } finally {
        tokenStore.closeWebSocketConnection(tokenId);
        releaseConnectionSlot();
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 连接已关闭  (队列: ${connectionQueue.active}/${batchSettings.maxActive})`,
          type: "info",
        });
      }
    });

    await Promise.all(taskPromises);
    isRunning.value = false;
    currentRunningTokenId.value = null;
    message.success("批量宝库结束");
  };

  /**
   * 一键梦境
   */
  const batchmengjing = async () => {
    if (selectedTokens.value.length === 0) return;
    isRunning.value = true;
    shouldStop.value = false;

    selectedTokens.value.forEach((id) => {
      tokenStatus.value[id] = "waiting";
    });

    const taskPromises = selectedTokens.value.map(async (tokenId) => {
      if (shouldStop.value) return;
      tokenStatus.value[tokenId] = "running";
      const token = tokens.value.find((t) => t.id === tokenId);
      try {
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== 开始咸王梦境: ${token.name} ===`,
          type: "info",
        });
        await ensureConnection(tokenId);
        if (shouldStop.value) return;
        const dayOfWeek = new Date().getDay();
        if (![0, 1, 3, 4].includes(dayOfWeek)) {
          addLog({
            time: new Date().toLocaleTimeString(),
            message: `=== ${token.name} 当前未在开放时间 ===`,
            type: "error",
          });
          return;
        }

        const send = (cmd, params, ms = 8000) =>
          tokenStore.sendMessageWithPromise(tokenId, cmd, params, ms);

        // 1) 用主线阵容的五个将（位置 0~4），不再写死吕布
        const info = await send("role_getroleinfo", {}, 8000);
        const mainTeam = info?.role?.battleTeam || {};
        const battleTeam = {};
        for (const [slot, hero] of Object.entries(mainTeam)) {
          const heroId = Number(hero?.heroId);
          if (heroId) battleTeam[String(slot)] = heroId;
        }
        const heroIds = Object.keys(battleTeam)
          .sort((a, b) => Number(a) - Number(b))
          .map((k) => battleTeam[k]);
        if (!heroIds.length) {
          addLog({
            time: new Date().toLocaleTimeString(),
            message: `${token.name} 主线阵容为空，跳过梦境`,
            type: "warning",
          });
          return;
        }

        // 2) 设置阵容；当天已设过会被服务端拒绝（2600040），那就沿用现有阵容继续打
        try {
          await send("dungeon_selecthero", { battleTeam }, 8000);
          addLog({
            time: new Date().toLocaleTimeString(),
            message: `=== ${token.name} 梦境阵容已设为 ${heroIds.join("/")} ===`,
            type: "info",
          });
        } catch (e) {
          addLog({
            time: new Date().toLocaleTimeString(),
            message: `${token.name} 设置阵容被拒（沿用当天阵容）：${String(e?.message || e).slice(0, 80)}`,
            type: "warning",
          });
        }
        await new Promise((r) => setTimeout(r, 600));

        // 3) 逐将作战：胜利继续；失败/平局累计 3 次换下一个将；五个将打完退出
        const MAX_FAILS = 3;
        const MAX_TURNS_PER_HERO = 30;
        const state = (await send("role_getroleinfo", {}, 8000))?.role?.dungeon || {};
        // 只打“当前阵容里真的有、且还有血”的将：不在阵容里打会回 400080（会白耗请求），
        // 血量归零的将也打不了。这样当天阵容是单吕布时，就只打吕布。
        let liveTeam = state.battleTeam || {};
        // 返回 null = 服务器还没给这个将建战场记录（没出过场），按“能打”处理；
        // 只有明确存在且 hp<=0 才算阵亡。设置阵容后服务器是懒初始化的，查不到很常见。
        const hpOf = (heroId) => {
          for (const v of Object.values(liveTeam)) {
            if (Number(v?.heroId) === Number(heroId)) return Number(v?.hp ?? 0);
          }
          return null;
        };
        let lastId = Number(state.id || 0);
        const startId = lastId;
        let wins = 0;
        let battles = 0;
        let stopAll = false;

        for (const heroId of heroIds) {
          if (shouldStop.value || stopAll) break;
          const hp = hpOf(heroId);
          if (hp !== null && hp <= 0) {
            addLog({
              time: new Date().toLocaleTimeString(),
              message: `${token.name} ${heroId} 不在当前阵容或血量已空，跳过`,
              type: "info",
            });
            continue;
          }
          let fails = 0;
          let turns = 0;
          while (
            fails < MAX_FAILS &&
            turns < MAX_TURNS_PER_HERO &&
            !shouldStop.value &&
            !stopAll
          ) {
            turns += 1;
            battles += 1;
            const before = lastId;
            try {
              const res = await send("fight_startdungeon", { heroId }, 15000);
              if (res?.role?.dungeon?.battleTeam) liveTeam = { ...liveTeam, ...res.role.dungeon.battleTeam };
              const after = Number(res?.role?.dungeon?.id || before);
              // 胜负以“层数前进 / 有奖励”为准；isWin 只有少数回包带，平局两条都没有
              const win =
                res?.battleData?.result?.isWin === true ||
                after > before ||
                Boolean(res?.reward);
              if (win) {
                wins += 1;
                lastId = Math.max(lastId, after);
                addLog({
                  time: new Date().toLocaleTimeString(),
                  message: `${token.name} ${heroId} 胜利（层 ${lastId}）`,
                  type: "success",
                });
              } else {
                fails += 1;
                addLog({
                  time: new Date().toLocaleTimeString(),
                  message: `${token.name} ${heroId} 未胜利（${fails}/${MAX_FAILS}）`,
                  type: "warning",
                });
              }
            } catch (e) {
              const msg = String(e?.message || e);
              // 2600080：这个将打不动/已阵亡 → 换下一个将（还有别的将能打）
              // 2600050：整号已通关/今日结束 → 直接收工
              if (msg.includes("2600050")) {
                stopAll = true;
                addLog({
                  time: new Date().toLocaleTimeString(),
                  message: `${token.name} 已通关/今日结束（2600050），收工`,
                  type: "info",
                });
                break;
              }
              if (msg.includes("2600080")) {
                addLog({
                  time: new Date().toLocaleTimeString(),
                  message: `${token.name} ${heroId} 阵亡或打不动，换下一个将`,
                  type: "warning",
                });
                break;
              }
              fails += 1;
              addLog({
                time: new Date().toLocaleTimeString(),
                message: `${token.name} ${heroId} 战斗出错（${fails}/${MAX_FAILS}）：${msg.slice(0, 60)}`,
                type: "error",
              });
            }
            await new Promise((r) => setTimeout(r, 350));
          }
        }

        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== ${token.name} 梦境结束：${battles} 场，胜 ${wins}，层 ${startId}→${lastId} ===`,
          type: wins ? "success" : "warning",
        });
        tokenStatus.value[tokenId] = "completed";
      } catch (error) {
        console.error(error);
        tokenStatus.value[tokenId] = "failed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 咸王梦境失败: ${error.message || "未知错误"}`,
          type: "error",
        });
      } finally {
        tokenStore.closeWebSocketConnection(tokenId);
        releaseConnectionSlot();
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 连接已关闭  (队列: ${connectionQueue.active}/${batchSettings.maxActive})`,
          type: "info",
        });
      }
    });

    await Promise.all(taskPromises);
    isRunning.value = false;
    currentRunningTokenId.value = null;
    message.success("批量梦境结束");
  };

  /**
   * 一键购买梦境商品
   */
  const batchBuyDreamItems = async () => {
    if (selectedTokens.value.length === 0) return;

    if (!isDungeonOpen()) {
      message.warning("当前不是梦境开放时间（周三/周四/周日/周一）");
      return;
    }

    const purchaseList = batchSettings.dreamPurchaseList || [];
    if (purchaseList.length === 0) {
      message.warning("请先在设置中配置购买清单");
      return;
    }

    isRunning.value = true;
    shouldStop.value = false;

    selectedTokens.value.forEach((id) => {
      tokenStatus.value[id] = "waiting";
    });

    const taskPromises = selectedTokens.value.map(async (tokenId) => {
      if (shouldStop.value) return;
      tokenStatus.value[tokenId] = "running";
      const token = tokens.value.find((t) => t.id === tokenId);
      try {
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== 开始梦境购买: ${token.name} ===`,
          type: "info",
        });
        await ensureConnection(tokenId);

        // 1. 获取角色信息以获得商店数据
        const roleInfo = await tokenStore.sendMessageWithPromise(
          tokenId,
          "role_getroleinfo",
          {},
          15000,
        );

        if (
          !roleInfo ||
          !roleInfo.role ||
          !roleInfo.role.dungeon ||
          !roleInfo.role.dungeon.merchant
        ) {
          throw new Error("无法获取梦境商店数据");
        }

        const merchantData = roleInfo.role.dungeon.merchant;
        const levelId = roleInfo.role.levelId || 0;
        let successCount = 0;
        let failCount = 0;

        const operations = [];

        for (const itemKey of purchaseList) {
          const [targetMerchantId, targetItemIndex] = itemKey
            .split("-")
            .map(Number);

          const merchantItems = merchantData[targetMerchantId];
          if (merchantItems) {
            for (let pos = 0; pos < merchantItems.length; pos++) {
              if (merchantItems[pos] === targetItemIndex) {
                operations.push({
                  merchantId: targetMerchantId,
                  index: targetItemIndex,
                  pos,
                });
              }
            }
          }
        }
        operations.sort((a, b) => {
          if (a.merchantId !== b.merchantId) return a.merchantId - b.merchantId;
          return b.pos - a.pos;
        });

        for (const op of operations) {
          if (shouldStop.value) break;

          if (levelId < 4000) {
            addLog({
              time: new Date().toLocaleTimeString(),
              message: `${token.name} 关卡数小于4000，无法购买`,
              type: "warning",
            });
            return;
          }

          try {
            const response = await tokenStore.sendMessageWithPromise(
              tokenId,
              "dungeon_buymerchant",
              {
                id: op.merchantId,
                index: op.index,
                pos: op.pos,
              },
              5000,
            );

            if (response && response.reward) {
              successCount++;
              const merchantName = merchantConfig[op.merchantId]
                ? merchantConfig[op.merchantId].name
                : `商人${op.merchantId}`;
              const itemName =
                merchantConfig[op.merchantId] &&
                merchantConfig[op.merchantId].items[op.index]
                  ? merchantConfig[op.merchantId].items[op.index]
                  : `商品${op.index}`;

              addLog({
                time: new Date().toLocaleTimeString(),
                message: `${token.name} 购买成功: ${merchantName} - ${itemName}`,
                type: "success",
              });
            } else {
              failCount++;
            }
          } catch (err) {
            failCount++;
          }
          await new Promise((r) => setTimeout(r, 500));
        }

        tokenStatus.value[tokenId] = "completed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `=== ${token.name} 梦境购买完成: 成功${successCount}, 失败${failCount} ===`,
          type: "success",
        });
      } catch (error) {
        console.error(error);
        tokenStatus.value[tokenId] = "failed";
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 梦境购买失败: ${error.message || "未知错误"}`,
          type: "error",
        });
      } finally {
        tokenStore.closeWebSocketConnection(tokenId);
        releaseConnectionSlot();
        addLog({
          time: new Date().toLocaleTimeString(),
          message: `${token.name} 连接已关闭  (队列: ${connectionQueue.active}/${batchSettings.maxActive})`,
          type: "info",
        });
      }
    });

    await Promise.all(taskPromises);
    isRunning.value = false;
    currentRunningTokenId.value = null;
    message.success("批量梦境购买结束");
  };

  return {
    batchbaoku13,
    batchbaoku45,
    batchmengjing,
    batchBuyDreamItems,
  };
}
