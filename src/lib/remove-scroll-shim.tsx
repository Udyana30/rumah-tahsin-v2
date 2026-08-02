import * as React from "react"
import OriginalRemoveScroll from "react-remove-scroll/dist/es2015/Combination"
import type { IRemoveScrollProps } from "react-remove-scroll/dist/es2015/types"

const RemoveScroll = React.forwardRef<HTMLElement, IRemoveScrollProps>(
  function RemoveScrollNoBar({ removeScrollBar = false, ...props }, ref) {
    return (
      <OriginalRemoveScroll
        ref={ref as React.Ref<HTMLElement>}
        removeScrollBar={removeScrollBar}
        {...props}
      />
    )
  }
) as typeof OriginalRemoveScroll

RemoveScroll.classNames = OriginalRemoveScroll.classNames

export { RemoveScroll }
