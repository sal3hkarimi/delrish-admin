"use client";

import { Ellipsis, Eye, Pencil, Trash2 } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";
import {
    Table,
    TableBody,
    TableCaption,
    TableCell,
    TableHead,
    TableHeader,
    TableRow
} from "@/components/ui/table";
import { toFaDigits } from "@/lib/persian/digits";

export interface Column<T> {
    id: string;
    header: ReactNode;
    cell: (row: T) => ReactNode;
    className?: string;
    headClassName?: string;
}

interface DataTableProps<T extends { id: string }> {
    columns: Column<T>[];
    rows: T[];
    rowActions?: (row: T) => ReactNode;
    caption?: string;
}

export function DataTable<T extends { id: string }>({
    columns,
    rows,
    rowActions,
    caption
}: DataTableProps<T>) {
    return (
        <Table>
            {caption ? (
                <TableCaption className="sr-only">{caption}</TableCaption>
            ) : null}
            <TableHeader>
                <TableRow className="hover:bg-transparent">
                    {columns.map((column) => (
                        <TableHead
                            key={column.id}
                            className={column.headClassName}
                        >
                            {column.header}
                        </TableHead>
                    ))}
                    {rowActions ? (
                        <TableHead className="w-12">
                            <span className="sr-only">عملیات</span>
                        </TableHead>
                    ) : null}
                </TableRow>
            </TableHeader>
            <TableBody>
                {rows.map((row) => (
                    <TableRow key={row.id}>
                        {columns.map((column) => (
                            <TableCell
                                key={column.id}
                                className={column.className}
                            >
                                {column.cell(row)}
                            </TableCell>
                        ))}
                        {rowActions ? (
                            <TableCell className="text-end">
                                {rowActions(row)}
                            </TableCell>
                        ) : null}
                    </TableRow>
                ))}
            </TableBody>
        </Table>
    );
}

/** The "#" column: intId with Persian digits. */
export function IntIdCell({ value }: { value: number }) {
    return (
        <span className="tabular-nums text-muted-foreground">
            {toFaDigits(value)}
        </span>
    );
}

interface RowActionsMenuProps {
    label: string;
    editHref?: string;
    viewHref?: string;
    onDelete?: () => void;
    extra?: ReactNode;
}

export function RowActionsMenu({
    label,
    editHref,
    viewHref,
    onDelete,
    extra
}: RowActionsMenuProps) {
    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={`عملیات برای «${label}»`}
                >
                    <Ellipsis />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
                {viewHref ? (
                    <DropdownMenuItem asChild>
                        <Link href={viewHref}>
                            <Eye />
                            نمایش
                        </Link>
                    </DropdownMenuItem>
                ) : null}
                {editHref ? (
                    <DropdownMenuItem asChild>
                        <Link href={editHref}>
                            <Pencil />
                            ویرایش
                        </Link>
                    </DropdownMenuItem>
                ) : null}
                {extra}
                {onDelete ? (
                    <>
                        <DropdownMenuSeparator />
                        <DropdownMenuItem
                            variant="destructive"
                            onSelect={onDelete}
                        >
                            <Trash2 />
                            حذف
                        </DropdownMenuItem>
                    </>
                ) : null}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
