"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  Archive,
  Inbox,
  LogOut,
  MoreHorizontal,
  Plus,
  Settings,
  Trash2,
  UserPlus,
} from "lucide-react";
import { Controller, useForm } from "react-hook-form";
import { toast } from "sonner";
import { z } from "zod";

import { ConfirmDialog } from "@/components/shared/confirm-dialog";
import { EmptyState } from "@/components/shared/empty-state";
import { ErrorState } from "@/components/shared/error-state";
import { FormField } from "@/components/shared/form-field";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuShortcut,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

export function ButtonDemo() {
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button>
          <Plus data-icon="inline-start" />
          New ticket
        </Button>
        <Button variant="secondary">Secondary</Button>
        <Button variant="outline">Outline</Button>
        <Button variant="ghost">Ghost</Button>
        <Button variant="destructive">
          <Trash2 data-icon="inline-start" />
          Delete
        </Button>
        <Button variant="link">Link</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button size="sm">Small</Button>
        <Button>Default</Button>
        <Button size="lg">Large</Button>
        <Button size="icon" variant="outline" aria-label="Settings">
          <Settings />
        </Button>
        <Button disabled>Disabled</Button>
      </div>
    </div>
  );
}

const ticketFormSchema = z.object({
  name: z.string().trim().min(2, "Enter at least 2 characters."),
  email: z.email("Enter a valid email address."),
  priority: z.enum(["low", "normal", "high", "urgent"], { error: "Choose a priority." }),
  message: z.string().trim().min(10, "Describe the issue in at least 10 characters."),
  notify: z.boolean(),
});

type TicketFormValues = z.infer<typeof ticketFormSchema>;

export function FormDemo() {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TicketFormValues>({
    resolver: zodResolver(ticketFormSchema),
    defaultValues: { name: "", email: "", message: "", notify: true },
  });

  async function onSubmit() {
    await new Promise((resolve) => setTimeout(resolve, 600));
    toast.success("Form is valid", { description: "Preview only. Nothing was saved." });
    reset();
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="grid max-w-xl gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Full name" required error={errors.name?.message}>
          {(control) => <Input autoComplete="name" {...control} {...register("name")} />}
        </FormField>
        <FormField label="Email" required error={errors.email?.message}>
          {(control) => (
            <Input type="email" autoComplete="email" {...control} {...register("email")} />
          )}
        </FormField>
      </div>
      <FormField
        label="Priority"
        required
        description="Urgent tickets get the shortest response target."
        error={errors.priority?.message}
      >
        {(fieldControl) => (
          <Controller
            control={control}
            name="priority"
            render={({ field }) => (
              <Select value={field.value ?? ""} onValueChange={field.onChange}>
                <SelectTrigger {...fieldControl} className="w-full" onBlur={field.onBlur}>
                  <SelectValue placeholder="Select a priority" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Low</SelectItem>
                  <SelectItem value="normal">Normal</SelectItem>
                  <SelectItem value="high">High</SelectItem>
                  <SelectItem value="urgent">Urgent</SelectItem>
                </SelectContent>
              </Select>
            )}
          />
        )}
      </FormField>
      <FormField label="Message" required error={errors.message?.message}>
        {(control) => <Textarea rows={4} {...control} {...register("message")} />}
      </FormField>
      <Controller
        control={control}
        name="notify"
        render={({ field }) => (
          <div className="flex items-center gap-2">
            <Checkbox
              id="notify"
              checked={field.value}
              onCheckedChange={(checked) => field.onChange(checked === true)}
            />
            <Label htmlFor="notify" className="font-normal">
              Email me when an agent replies
            </Label>
          </div>
        )}
      />
      <div className="flex gap-2">
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "Checking…" : "Submit"}
        </Button>
        <Button type="button" variant="ghost" onClick={() => reset()}>
          Reset
        </Button>
      </div>
    </form>
  );
}

export function ToggleDemo() {
  return (
    <div className="flex flex-col gap-4 sm:flex-row sm:gap-8">
      <div className="flex items-center gap-2">
        <Switch id="ai-replies" defaultChecked />
        <Label htmlFor="ai-replies" className="font-normal">
          AI suggested replies
        </Label>
      </div>
      <div className="flex items-center gap-2">
        <Switch id="away" />
        <Label htmlFor="away" className="font-normal">
          Set me as away
        </Label>
      </div>
      <div className="flex items-center gap-2">
        <Checkbox id="terms" />
        <Label htmlFor="terms" className="font-normal">
          Checkbox
        </Label>
      </div>
    </div>
  );
}

export function OverlayDemo() {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <ConfirmDialog
        trigger={
          <Button variant="destructive">
            <Trash2 data-icon="inline-start" />
            Remove member
          </Button>
        }
        title="Remove Priya from the workspace?"
        description="She'll lose access immediately. Her assigned tickets become unassigned."
        confirmLabel="Remove member"
        destructive
        onConfirm={async () => {
          await new Promise((resolve) => setTimeout(resolve, 800));
          toast("Preview only", { description: "No member was removed." });
        }}
      />

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="outline" size="icon" aria-label="Ticket actions">
            <MoreHorizontal />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" className="w-48">
          <DropdownMenuLabel>Ticket #1042</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem>
            <UserPlus />
            Assign to me
          </DropdownMenuItem>
          <DropdownMenuItem>
            <Archive />
            Mark resolved
            <DropdownMenuShortcut>⌘E</DropdownMenuShortcut>
          </DropdownMenuItem>
          <DropdownMenuSeparator />
          <DropdownMenuItem variant="destructive">
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <Tooltip>
        <TooltipTrigger asChild>
          <Button variant="outline">Hover me</Button>
        </TooltipTrigger>
        <TooltipContent>First response due in 25 minutes</TooltipContent>
      </Tooltip>

      <Popover>
        <PopoverTrigger asChild>
          <Button variant="outline">Popover</Button>
        </PopoverTrigger>
        <PopoverContent className="w-72">
          <PopoverHeader>
            <PopoverTitle>SLA policy</PopoverTitle>
            <PopoverDescription>
              Urgent tickets need a first reply within 30 minutes during business hours.
            </PopoverDescription>
          </PopoverHeader>
        </PopoverContent>
      </Popover>

      <Sheet>
        <SheetTrigger asChild>
          <Button variant="outline">Side panel</Button>
        </SheetTrigger>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Customer details</SheetTitle>
            <SheetDescription>Side panels hold details without leaving the page.</SheetDescription>
          </SheetHeader>
        </SheetContent>
      </Sheet>
    </div>
  );
}

export function ToastDemo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => toast.success("Ticket resolved")}>
        Success
      </Button>
      <Button
        variant="outline"
        onClick={() =>
          toast.error("Couldn't send reply", { description: "Check your connection." })
        }
      >
        Error
      </Button>
      <Button
        variant="outline"
        onClick={() => toast.warning("SLA breach in 10 minutes", { description: "Ticket #1042" })}
      >
        Warning
      </Button>
      <Button variant="outline" onClick={() => toast.info("Priya is viewing this ticket")}>
        Info
      </Button>
    </div>
  );
}

export function StatesDemo() {
  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <EmptyState
        icon={Inbox}
        title="No conversations yet"
        description="When customers message you through the chat widget, their conversations appear here."
        action={
          <Button size="sm">
            <Plus data-icon="inline-start" />
            Install the widget
          </Button>
        }
      />
      <ErrorState onRetry={() => toast("Retrying… (preview)")} />
    </div>
  );
}

export function UserMenuItemsDemo() {
  return (
    <>
      <DropdownMenuItem>
        <Settings />
        Account settings
      </DropdownMenuItem>
      <DropdownMenuItem>
        <LogOut />
        Log out
      </DropdownMenuItem>
    </>
  );
}
