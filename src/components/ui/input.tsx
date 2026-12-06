import * as React from "react"
import { cn } from "@/lib/utils"
import { Search, X, Eye, EyeOff, ChevronUp, ChevronDown } from "lucide-react"

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {
  leftIcon?: React.ReactNode
  rightIcon?: React.ReactNode
  variant?: "default" | "surface"
}

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, leftIcon, rightIcon, variant = "default", ...props }, ref) => {
    const [showPassword, setShowPassword] = React.useState(false)
    const isPassword = type === "password"
    const actualType = isPassword ? (showPassword ? "text" : "password") : type

    const hasLeftIcon = !!leftIcon
    const hasRightIcon = !!rightIcon || isPassword

    return (
      <div className="relative flex w-full items-center">
        <input
          type={actualType}
          className={cn(
            "peer flex w-full py-2 text-base placeholder:text-muted-foreground transition-all duration-200 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50 md:text-sm [&::-ms-reveal]:hidden [&::-ms-clear]:hidden [&::-webkit-contacts-auto-fill-button]:hidden [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden",
            variant === "surface"
              ? "h-10 rounded-xl border border-black/10 dark:border-white/10 border-t-white/80 dark:border-t-white/20 bg-card/90 dark:bg-[#161c28]/90 text-foreground shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_0_rgba(255,255,255,0.8)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_0_rgba(255,255,255,0.1)] focus-visible:ring-1 focus-visible:ring-primary/40"
              : "h-11 rounded-lg border border-border bg-input text-input-foreground shadow-inset focus-visible:ring-2 focus-visible:ring-ring/50 focus-visible:border-transparent",
            hasLeftIcon ? "pl-10" : variant === "surface" ? "px-3.5" : "px-4",
            hasRightIcon ? "pr-10" : variant === "surface" ? "pr-3.5" : "pr-4",
            className
          )}
          ref={ref}
          {...props}
        />
        {leftIcon && (
          <div className="absolute left-3.5 top-0 bottom-0 flex items-center justify-center text-muted-foreground pointer-events-none select-none z-10 peer-focus:text-primary transition-colors duration-200">
            {leftIcon}
          </div>
        )}
        {rightIcon ? (
          <div className="absolute right-3.5 top-0 bottom-0 flex items-center justify-center text-muted-foreground z-10 peer-focus:text-primary transition-colors duration-200">
            {rightIcon}
          </div>
        ) : isPassword ? (
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3.5 top-0 bottom-0 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors focus:outline-none active:scale-95 z-10 cursor-pointer peer-focus:text-primary"
            title={showPassword ? "Sembunyikan sandi" : "Tampilkan sandi"}
          >
            {showPassword ? <EyeOff className="h-4.5 w-4.5" /> : <Eye className="h-4.5 w-4.5" />}
          </button>
        ) : null}
      </div>
    )
  }
)
Input.displayName = "Input"

export interface SearchInputProps extends Omit<InputProps, 'leftIcon' | 'rightIcon'> {
  onClear?: () => void
  onSearch?: (value: string) => void
  onValueChange?: (value: string) => void
  containerClassName?: string
}

const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ className, containerClassName, value, onChange, onClear, onSearch, onValueChange, placeholder = "Cari...", ...props }, ref) => {
    const [localValue, setLocalValue] = React.useState("")
    const isControlled = value !== undefined
    const currentValue = isControlled ? (value as string) : localValue

    const handleTextChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!isControlled) {
        setLocalValue(e.target.value)
      }
      if (onChange) {
        onChange(e)
      }
      if (onValueChange) {
        onValueChange(e.target.value)
      }
    }

    const handleClear = () => {
      if (!isControlled) {
        setLocalValue("")
      }
      if (onValueChange) {
        onValueChange("")
      }
      if (onClear) {
        onClear()
      }
      if (onSearch) {
        onSearch("")
      }
    }

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter") {
        e.preventDefault()
        if (onSearch) {
          onSearch(currentValue)
        }
      }
    }

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault()
      if (onSearch) {
        onSearch(currentValue)
      }
    }

    return (
      <form onSubmit={handleSubmit} className={cn("relative flex items-center min-w-[180px]", containerClassName)}>
        <Input
          type="search"
          enterKeyHint="search"
          value={currentValue}
          onChange={handleTextChange}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          className={cn(
            "w-full h-9 text-[11px] font-medium text-foreground placeholder:text-muted-foreground/60 placeholder:font-normal",
            "bg-card/90 dark:bg-[#161c28]/90",
            "border border-black/10 dark:border-white/10 border-t-white/80 dark:border-t-white/20 rounded-xl",
            "shadow-[0_1px_2px_rgba(0,0,0,0.05),_inset_0_1px_1px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_2px_rgba(0,0,0,0.3),_inset_0_1px_1px_rgba(0,0,0,0.2)]",
            "focus-visible:ring-1 focus-visible:ring-primary/40 focus-visible:border-primary/40 transition-all",
            className
          )}
          leftIcon={
            <button
              type="submit"
              className="p-1 text-muted-foreground hover:text-primary transition-colors cursor-pointer outline-none focus:outline-none"
              title="Cari"
            >
              <Search className="h-3.5 w-3.5" />
            </button>
          }
          rightIcon={
            currentValue ? (
              <button
                type="button"
                onClick={handleClear}
                className="p-0.5 rounded-md hover:bg-muted text-muted-foreground hover:text-foreground transition-colors cursor-pointer active:scale-95"
                title="Bersihkan Pencarian"
              >
                <X className="h-3 w-3" />
              </button>
            ) : undefined
          }
          ref={ref}
          {...props}
        />
      </form>
    )
  }
)
SearchInput.displayName = "SearchInput"

export interface NumberInputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, "onChange" | "value"> {
  value: number
  onChange: (val: number) => void
  min?: number
  max?: number
  step?: number
  className?: string
  variant?: InputProps["variant"]
  leftIcon?: React.ReactNode
}

const NumberInput = React.forwardRef<HTMLInputElement, NumberInputProps>(
  ({ value, onChange, min = 1, max = 999, step = 1, className, disabled, onBlur, ...props }, ref) => {
    // Local string state to allow clearing input & fluid typing without forced leading zeros
    const [displayVal, setDisplayVal] = React.useState<string>(
      value !== undefined && value !== null ? String(value) : ""
    )

    // Synchronize local display value when parent value changes
    React.useEffect(() => {
      setDisplayVal(value !== undefined && value !== null ? String(value) : "")
    }, [value])

    const handleIncrement = () => {
      if (disabled) return
      const currentNum = parseInt(displayVal, 10) || 0
      const newVal = Math.min(max, currentNum + step)
      setDisplayVal(String(newVal))
      onChange(newVal)
    }

    const handleDecrement = () => {
      if (disabled) return
      const currentNum = parseInt(displayVal, 10) || 0
      const newVal = Math.max(min, currentNum - step)
      setDisplayVal(String(newVal))
      onChange(newVal)
    }

    const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
      const rawText = e.target.value

      // Allow empty field while user is clearing/editing text
      if (rawText === "") {
        setDisplayVal("")
        onChange(0)
        return
      }

      // Extract numeric digits
      const digits = rawText.replace(/\D/g, "")
      if (digits === "") {
        setDisplayVal("")
        onChange(0)
        return
      }

      // Parse integer (automatically strips leading zeros, e.g. "05" -> 5)
      const parsedNum = parseInt(digits, 10)
      const safeVal = Math.min(max, parsedNum)
      setDisplayVal(String(safeVal))
      onChange(safeVal)
    }

    const handleInputBlur = (e: React.FocusEvent<HTMLInputElement>) => {
      // Normalize empty or out-of-bounds value on blur
      if (displayVal === "" || parseInt(displayVal, 10) < min) {
        const fallback = Math.max(min, 1)
        setDisplayVal(String(fallback))
        onChange(fallback)
      }
      if (onBlur) {
        onBlur(e)
      }
    }

    const numericVal = parseInt(displayVal, 10) || 0

    return (
      <Input
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        value={displayVal}
        onChange={handleInputChange}
        onBlur={handleInputBlur}
        disabled={disabled}
        className={cn("pr-10 font-semibold", className)}
        rightIcon={
          <div className="flex flex-col gap-0.5 justify-center py-1">
            <button
              type="button"
              onClick={handleIncrement}
              disabled={disabled || numericVal >= max}
              className="flex items-center justify-center w-5 h-3 rounded-t text-muted-foreground hover:text-primary active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <ChevronUp className="w-3 h-3" />
            </button>
            <button
              type="button"
              onClick={handleDecrement}
              disabled={disabled || numericVal <= min}
              className="flex items-center justify-center w-5 h-3 rounded-b text-muted-foreground hover:text-primary active:scale-95 disabled:opacity-30 disabled:pointer-events-none cursor-pointer transition-colors"
            >
              <ChevronDown className="w-3 h-3" />
            </button>
          </div>
        }
        ref={ref}
        {...props}
      />
    )
  }
)
NumberInput.displayName = "NumberInput"

export { Input, SearchInput, NumberInput }
