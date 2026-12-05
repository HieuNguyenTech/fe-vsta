import { mutationOptions } from '@tanstack/react-query';
import { changePassword, updateProfile, type PasswordChange, type ProfileChanges } from './service';

export const accountMutations = {
  updateProfile: () =>
    mutationOptions({ mutationFn: (changes: ProfileChanges) => updateProfile(changes) }),
  changePassword: () =>
    mutationOptions({ mutationFn: (change: PasswordChange) => changePassword(change) })
};
