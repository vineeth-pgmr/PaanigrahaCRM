import { TextField as MuiTextField } from '@mui/material'

export default function TextField({
  InputProps,
  InputLabelProps,
  SelectProps,
  inputProps,
  slotProps,
  ...props
}) {
  return (
    <MuiTextField
      {...props}
      slotProps={{
        ...slotProps,
        input: { ...InputProps, ...slotProps?.input },
        inputLabel: { ...InputLabelProps, ...slotProps?.inputLabel },
        htmlInput: { ...inputProps, ...slotProps?.htmlInput },
        select: { ...SelectProps, ...slotProps?.select },
      }}
    />
  )
}
