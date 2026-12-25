"use client";

import * as React from "react";

import { subDays } from "date-fns";
import { useTranslations } from "next-intl";
import type { DateRange } from "react-day-picker";
import { enUS, es, ja, ko, zhCN } from "react-day-picker/locale";

import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { useActiveLocale } from "@/i18n/locale-store";

interface DateRangePickerProps {
  value?: DateRange;
  onChange?: (value: DateRange | undefined) => void;
}

const CALENDAR_LOCALES = { en: enUS, es, ja, ko, zh: zhCN };

export function DateRangePicker({ value, onChange }: DateRangePickerProps) {
  const locale = useActiveLocale();
  const t = useTranslations("dateRangePicker");
  const formatter = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric" });
  const [open, setOpen] = React.useState(false);
  const [internalDateRange, setInternalDateRange] = React.useState<DateRange | undefined>(() => {
    const to = new Date();
    const from = subDays(to, 29);
    return { from, to };
  });
  const dateRange = value ?? internalDateRange;
  let dateRangeLabel = t("selectDate");

  if (dateRange?.from) {
    dateRangeLabel = formatter.format(dateRange.from);
  }

  if (dateRange?.from && dateRange.to) {
    dateRangeLabel = `${formatter.format(dateRange.from)} - ${formatter.format(dateRange.to)}`;
  }

  const handleDateChange = (nextValue: DateRange | undefined) => {
    if (!value) {
      setInternalDateRange(nextValue);
    }
    onChange?.(nextValue);
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="outline" id="date" className="font-normal">
          {dateRangeLabel}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto overflow-hidden p-0" align="end">
        <Calendar
          mode="range"
          locale={CALENDAR_LOCALES[locale]}
          defaultMonth={dateRange?.from}
          selected={dateRange}
          onSelect={handleDateChange}
          numberOfMonths={2}
        />
      </PopoverContent>
    </Popover>
  );
}
