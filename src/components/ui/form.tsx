"use client";

import { Slot } from "@radix-ui/react-slot";
import * as React from "react";
import {
    Controller,
    FormProvider,
    useFormContext,
    useFormState,
    type ControllerProps,
    type FieldPath,
    type FieldValues
} from "react-hook-form";
import { cn } from "@/lib/utils";
import { Label } from "./label";

export const Form = FormProvider;

const FormFieldContext = React.createContext<{ name: string } | null>(null);
const FormItemContext = React.createContext<{ id: string } | null>(null);

export function FormField<
    TFieldValues extends FieldValues = FieldValues,
    TName extends FieldPath<TFieldValues> = FieldPath<TFieldValues>,
    TTransformedValues = TFieldValues
>(props: ControllerProps<TFieldValues, TName, TTransformedValues>) {
    return (
        <FormFieldContext.Provider value={{ name: props.name }}>
            <Controller {...props} />
        </FormFieldContext.Provider>
    );
}

export function useFormField() {
    const fieldContext = React.useContext(FormFieldContext);
    const itemContext = React.useContext(FormItemContext);
    const { getFieldState } = useFormContext();
    const formState = useFormState({ name: fieldContext?.name });
    if (!fieldContext || !itemContext)
        throw new Error(
            "useFormField must be used inside <FormField> and <FormItem>"
        );
    const fieldState = getFieldState(fieldContext.name, formState);
    const { id } = itemContext;
    return {
        id,
        name: fieldContext.name,
        formItemId: `${id}-form-item`,
        formDescriptionId: `${id}-form-item-description`,
        formMessageId: `${id}-form-item-message`,
        ...fieldState
    };
}

export function FormItem({ className, ...props }: React.ComponentProps<"div">) {
    const id = React.useId();
    return (
        <FormItemContext.Provider value={{ id }}>
            <div className={cn("grid gap-2", className)} {...props} />
        </FormItemContext.Provider>
    );
}

export function FormLabel({
    className,
    required,
    children,
    ...props
}: React.ComponentProps<typeof Label> & { required?: boolean }) {
    const { error, formItemId } = useFormField();
    return (
        <Label
            data-error={Boolean(error)}
            className={cn("data-[error=true]:text-destructive", className)}
            htmlFor={formItemId}
            {...props}
        >
            {children}
            {required ? (
                <span className="text-destructive" aria-hidden>
                    *
                </span>
            ) : null}
        </Label>
    );
}

export function FormControl(props: React.ComponentProps<typeof Slot>) {
    const { error, formItemId, formDescriptionId, formMessageId } =
        useFormField();
    return (
        <Slot
            id={formItemId}
            aria-describedby={
                error
                    ? `${formDescriptionId} ${formMessageId}`
                    : formDescriptionId
            }
            aria-invalid={Boolean(error)}
            {...props}
        />
    );
}

export function FormDescription({
    className,
    ...props
}: React.ComponentProps<"p">) {
    const { formDescriptionId } = useFormField();
    return (
        <p
            id={formDescriptionId}
            className={cn("text-xs leading-5 text-muted-foreground", className)}
            {...props}
        />
    );
}

export function FormMessage({
    className,
    children,
    ...props
}: React.ComponentProps<"p">) {
    const { error, formMessageId } = useFormField();
    const body = error ? String(error.message ?? "") : children;
    if (!body) return null;
    return (
        <p
            id={formMessageId}
            role="alert"
            className={cn("text-xs font-medium text-destructive", className)}
            {...props}
        >
            {body}
        </p>
    );
}
