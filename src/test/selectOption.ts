import { screen, within } from '@testing-library/react'
import type { UserEvent } from '@testing-library/user-event'

/** Opens a SearchSelect combobox and picks an option by its visible label. */
export async function chooseOption(user: UserEvent, trigger: HTMLElement, optionLabel: string | RegExp) {
  await user.click(trigger)

  const listbox = await screen.findByRole('listbox')

  await user.click(within(listbox).getByRole('option', { name: optionLabel }))
}
