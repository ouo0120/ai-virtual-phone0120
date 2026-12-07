"use client";

import { useEffect, useMemo, useState, type CSSProperties } from "react";
import { isMobileShell } from "@/lib/mobile-shell";

// 全屏壳（APK v1 那种：页面画到透明状态栏下面）里 adjustResize 不生效，
// 布局视口不会随键盘收缩，position: absolute; bottom: 0 的聊天输入栏会
// 留在布局底部、被键盘盖住。visualViewport 会随键盘收缩，用它把输入栏
// 顶起来；只在真手机壳上生效，桌面不受影响。
export function useChatKeyboardLiftStyle(): CSSProperties {
    const [offset, setOffset] = useState(0);

    useEffect(() => {
        if (typeof window === "undefined") return;
        // 桌面不做任何事：物理键盘不会让视口收缩。
        if (!isMobileShell()) return;
        const viewport = window.visualViewport;
        if (!viewport) return;

        const update = () => {
            // 键盘打开时 visualViewport 变矮，差值就是键盘高度；键盘收起时恢复 0。
            const next = Math.max(0, Math.round(window.innerHeight - viewport.height - viewport.offsetTop));
            setOffset(next);
        };

        // 焦点切换 / 键盘动画期间分批重算，覆盖 resize 事件到达前的间隙。
        const timers: number[] = [];
        const scheduleUpdate = () => {
            update();
            for (const delay of [50, 250, 600]) {
                timers.push(window.setTimeout(update, delay));
            }
        };

        update();
        viewport.addEventListener("resize", update);
        viewport.addEventListener("scroll", update);
        window.addEventListener("resize", update);
        window.addEventListener("focusin", scheduleUpdate);
        window.addEventListener("focusout", scheduleUpdate);

        return () => {
            for (const timer of timers) window.clearTimeout(timer);
            viewport.removeEventListener("resize", update);
            viewport.removeEventListener("scroll", update);
            window.removeEventListener("resize", update);
            window.removeEventListener("focusin", scheduleUpdate);
            window.removeEventListener("focusout", scheduleUpdate);
        };
    }, []);

    return useMemo(
        () => (offset > 0 ? { transform: `translateY(${-offset}px)` } : {}),
        [offset],
    );
}
