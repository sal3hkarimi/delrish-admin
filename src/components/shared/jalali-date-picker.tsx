"use client";

import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import {
    useEffect,
    useMemo,
    useRef,
    useState,
    type ComponentProps,
    type KeyboardEvent
} from "react";
import { Button } from "@/components/ui/button";
import {
    Popover,
    PopoverContent,
    PopoverTrigger
} from "@/components/ui/popover";
import {
    formatJalaliDate,
    fromJalaliParts,
    JALALI_MONTHS,
    JALALI_WEEKDAYS,
    JALALI_WEEKDAYS_SHORT,
    jalaliDaysInMonth,
    parseApiDate,
    saturdayFirstWeekday,
    toApiDate,
    toJalaliParts
} from "@/lib/date/jalali";
import { toFaDigits } from "@/lib/persian/digits";
import { cn } from "@/lib/utils";

function noon(date: Date): Date {
    const copy = new Date(date);
    copy.setHours(12, 0, 0, 0);
    return copy;
}

function sameDay(a: Date | null, b: Date | null): boolean {
    return Boolean(a && b && toApiDate(a) === toApiDate(b));
}

function shiftMonth(year: number, month: number, delta: number) {
    let m = month + delta;
    let y = year;
    while (m < 0) {
        m += 12;
        y -= 1;
    }
    while (m > 11) {
        m -= 12;
        y += 1;
    }
    return { year: y, month: m };
}

type JalaliDatePickerProps = Omit<
    ComponentProps<"button">,
    "value" | "onChange"
> & {
    /** Gregorian "YYYY-MM-DD" or ''. */
    value: string;
    onChange: (value: string) => void;
    placeholder?: string;
    clearable?: boolean;
    minYear?: number;
    maxYear?: number;
};

export function JalaliDatePicker({
    value,
    onChange,
    placeholder = "تاریخ را انتخاب کنید",
    clearable = true,
    minYear = 1300,
    maxYear,
    disabled,
    className,
    ...triggerProps
}: JalaliDatePickerProps) {
    const selected = useMemo(() => parseApiDate(value), [value]);
    const [open, setOpen] = useState(false);
    const [focused, setFocused] = useState<Date>(() =>
        noon(selected ?? new Date())
    );
    const [view, setView] = useState(() => {
        const p = toJalaliParts(noon(selected ?? new Date()));
        return { year: p.year, month: p.month };
    });
    const gridRef = useRef<HTMLDivElement>(null);

    const today = noon(new Date());
    const lastYear = maxYear ?? toJalaliParts(today).year + 10;
    const years = useMemo(() => {
        const list: number[] = [];
        for (
            let y = Math.max(lastYear, view.year);
            y >= Math.min(minYear, view.year);
            y -= 1
        )
            list.push(y);
        return list;
    }, [lastYear, minYear, view.year]);

    const handleOpenChange = (next: boolean) => {
        if (next) {
            const base = noon(selected ?? new Date());
            const p = toJalaliParts(base);
            setFocused(base);
            setView({ year: p.year, month: p.month });
        }
        setOpen(next);
    };

    useEffect(() => {
        if (!open) return;
        const frame = requestAnimationFrame(() => {
            gridRef.current
                ?.querySelector<HTMLButtonElement>('button[tabindex="0"]')
                ?.focus();
        });
        return () => cancelAnimationFrame(frame);
    }, [open, focused]);

    const moveFocus = (date: Date) => {
        const next = noon(date);
        const p = toJalaliParts(next);
        setFocused(next);
        setView({ year: p.year, month: p.month });
    };

    const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
        // RTL: the left arrow moves forward in time.
        const deltas: Record<string, number> = {
            ArrowLeft: 1,
            ArrowRight: -1,
            ArrowDown: 7,
            ArrowUp: -7
        };
        const delta = deltas[event.key];
        if (delta !== undefined) {
            event.preventDefault();
            const next = new Date(focused);
            next.setDate(next.getDate() + delta);
            moveFocus(next);
            return;
        }
        if (event.key === "PageUp" || event.key === "PageDown") {
            event.preventDefault();
            const p = toJalaliParts(focused);
            const target = shiftMonth(
                p.year,
                p.month,
                event.key === "PageDown" ? 1 : -1
            );
            const day = Math.min(
                p.day,
                jalaliDaysInMonth(target.year, target.month)
            );
            moveFocus(fromJalaliParts({ ...target, day }));
        }
    };

    const choose = (date: Date) => {
        onChange(toApiDate(date));
        setOpen(false);
    };

    const firstOfMonth = fromJalaliParts({
        year: view.year,
        month: view.month,
        day: 1
    });
    const offset = saturdayFirstWeekday(firstOfMonth);
    const daysInMonth = jalaliDaysInMonth(view.year, view.month);
    const focusedParts = toJalaliParts(focused);
    const focusedInView =
        focusedParts.year === view.year && focusedParts.month === view.month;
    const cells: (number | null)[] = [
        ...Array.from({ length: offset }, () => null),
        ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
    ];

    const triggerLabel = selected
        ? `${JALALI_WEEKDAYS[saturdayFirstWeekday(selected)]}، ${formatJalaliDate(selected, "long")}`
        : placeholder;

    const selectClass =
        "h-8 rounded-md border border-input bg-card px-2 text-sm outline-none focus-visible:ring-[3px] focus-visible:ring-ring/40";

    return (
        <Popover open={open} onOpenChange={handleOpenChange}>
            <PopoverTrigger asChild>
                <Button
                    variant="outline"
                    disabled={disabled}
                    className={cn(
                        "w-full justify-start gap-2 px-3 font-normal aria-invalid:border-destructive",
                        !selected && "text-muted-foreground",
                        className
                    )}
                    {...triggerProps}
                >
                    <CalendarDays className="size-4 opacity-70" aria-hidden />
                    <span className="truncate">{triggerLabel}</span>
                </Button>
            </PopoverTrigger>
            <PopoverContent
                className="w-[19rem] p-3"
                onOpenAutoFocus={(event) => event.preventDefault()}
            >
                <div className="mb-3 flex items-center justify-between gap-2">
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                            setView((v) => shiftMonth(v.year, v.month, -1))
                        }
                        aria-label="ماه قبل"
                    >
                        <ChevronRight />
                    </Button>
                    <div className="flex items-center gap-1.5">
                        <select
                            aria-label="ماه"
                            className={selectClass}
                            value={view.month}
                            onChange={(event) =>
                                setView((v) => ({
                                    ...v,
                                    month: Number(event.target.value)
                                }))
                            }
                        >
                            {JALALI_MONTHS.map((name, index) => (
                                <option key={name} value={index}>
                                    {name}
                                </option>
                            ))}
                        </select>
                        <select
                            aria-label="سال"
                            className={cn(selectClass, "tabular-nums")}
                            value={view.year}
                            onChange={(event) =>
                                setView((v) => ({
                                    ...v,
                                    year: Number(event.target.value)
                                }))
                            }
                        >
                            {years.map((year) => (
                                <option key={year} value={year}>
                                    {toFaDigits(year)}
                                </option>
                            ))}
                        </select>
                    </div>
                    <Button
                        variant="ghost"
                        size="icon-sm"
                        onClick={() =>
                            setView((v) => shiftMonth(v.year, v.month, 1))
                        }
                        aria-label="ماه بعد"
                    >
                        <ChevronLeft />
                    </Button>
                </div>

                <div
                    className="grid grid-cols-7 gap-1 text-center text-xs text-muted-foreground"
                    aria-hidden
                >
                    {JALALI_WEEKDAYS_SHORT.map((day) => (
                        <span key={day} className="py-1">
                            {day}
                        </span>
                    ))}
                </div>

                <div
                    ref={gridRef}
                    role="group"
                    aria-label={`${JALALI_MONTHS[view.month]} ${toFaDigits(view.year)}`}
                    className="mt-1 grid grid-cols-7 gap-1"
                    onKeyDown={onGridKeyDown}
                >
                    {cells.map((day, index) => {
                        if (day === null)
                            return <span key={`blank-${index}`} />;
                        const date = fromJalaliParts({
                            year: view.year,
                            month: view.month,
                            day
                        });
                        const isSelected = sameDay(date, selected);
                        const isToday = sameDay(date, today);
                        const isFocused = focusedInView
                            ? focusedParts.day === day
                            : day === 1;
                        const isFriday = saturdayFirstWeekday(date) === 6;
                        return (
                            <button
                                key={day}
                                type="button"
                                tabIndex={isFocused ? 0 : -1}
                                onClick={() => choose(date)}
                                onFocus={() => {
                                    if (!sameDay(date, focused))
                                        setFocused(date);
                                }}
                                aria-pressed={isSelected}
                                aria-label={formatJalaliDate(date, "long")}
                                className={cn(
                                    "grid h-9 place-items-center rounded-md text-sm tabular-nums transition-colors duration-150 outline-none hover:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50",
                                    isFriday &&
                                        !isSelected &&
                                        "text-destructive/80",
                                    isToday &&
                                        !isSelected &&
                                        "font-bold text-primary ring-1 ring-primary/40",
                                    isSelected &&
                                        "bg-primary font-semibold text-primary-foreground hover:bg-primary/90"
                                )}
                            >
                                {toFaDigits(day)}
                            </button>
                        );
                    })}
                </div>

                <div className="mt-3 flex items-center justify-between border-t pt-3">
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => choose(today)}
                    >
                        امروز
                    </Button>
                    {clearable && value ? (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="text-muted-foreground"
                            onClick={() => {
                                onChange("");
                                setOpen(false);
                            }}
                        >
                            پاک کردن
                        </Button>
                    ) : null}
                </div>
            </PopoverContent>
        </Popover>
    );
}
