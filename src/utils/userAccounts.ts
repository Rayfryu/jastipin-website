export interface RegisteredAccount {
  id: string;
  email: string;
  fullName: string;
  role: 'buyer' | 'admin_jastiper';
  password: string;
  phone?: string;
}

const DEFAULT_USERS: RegisteredAccount[] = [
  {
    id: 'usr-seller-01',
    email: 'admin.jastiper@jastipgo.id',
    fullName: 'Arya Pratama',
    role: 'admin_jastiper',
    password: 'AdminJastip2026!',
    phone: '0812-8888-0001',
  },
  {
    id: 'usr-seller-02',
    email: 'hana.jastiper@jastipgo.id',
    fullName: 'Hana Matsuda',
    role: 'admin_jastiper',
    password: 'HanaJastip2026!',
    phone: '0812-9999-0002',
  },
  {
    id: 'usr-buyer-01',
    email: 'siti.rahmawati@gmail.com',
    fullName: 'Siti Rahmawati',
    role: 'buyer',
    password: 'BuyerSecret2026!',
    phone: '0813-7777-0002',
  },
];

const STORAGE_KEY = 'jastipgo_users_list';

const generateStableUserId = (role: 'buyer' | 'admin_jastiper', email: string): string => {
  const prefix = role === 'admin_jastiper' ? 'usr-seller' : 'usr-buyer';
  const slug = email
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
    .slice(0, 12);
  return `${prefix}-${slug}-${Math.random().toString(36).slice(2, 6)}`;
};

export const getRegisteredUsers = (): RegisteredAccount[] => {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        let needsResave = false;
        const merged: RegisteredAccount[] = parsed.map((u: RegisteredAccount) => {
          if (!u.id) {
            needsResave = true;
            const matchedDefault = DEFAULT_USERS.find(
              def => def.email.toLowerCase() === u.email.toLowerCase()
            );
            return {
              ...u,
              id: matchedDefault?.id || generateStableUserId(u.role, u.email),
            };
          }
          return u;
        });

        const existingEmails = new Set(merged.map((u: RegisteredAccount) => u.email.toLowerCase()));

        for (const defUser of DEFAULT_USERS) {
          if (!existingEmails.has(defUser.email.toLowerCase())) {
            merged.push(defUser);
            needsResave = true;
          } else {
            const idx = merged.findIndex(
              (u: RegisteredAccount) => u.email.toLowerCase() === defUser.email.toLowerCase()
            );
            if (idx !== -1) {
              if (!merged[idx].password) {
                merged[idx].password = defUser.password;
                needsResave = true;
              }
              if (merged[idx].id !== defUser.id) {
                merged[idx].id = defUser.id;
                needsResave = true;
              }
            }
          }
        }

        if (needsResave) {
          localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
        }

        return merged;
      }
    }
  } catch (e) {
    console.error('Error reading registered users from storage:', e);
  }

  // Seed default users if storage is empty
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(DEFAULT_USERS));
  } catch (e) {
    console.error('Error seeding default users:', e);
  }
  return DEFAULT_USERS;
};

export interface RegistrationResult {
  success: boolean;
  user?: RegisteredAccount;
  error?: string;
}

export const saveRegisteredUser = (
  user: Omit<RegisteredAccount, 'id'> & { id?: string }
): RegistrationResult => {
  try {
    const current = getRegisteredUsers();
    const cleanEmail = user.email.trim().toLowerCase();
    const existing = current.find(u => u.email.trim().toLowerCase() === cleanEmail);

    if (existing) {
      return {
        success: false,
        error: `Email "${cleanEmail}" sudah terdaftar. Silakan gunakan email lain atau langsung masuk akun.`,
      };
    }

    const newUser: RegisteredAccount = {
      id: user.id || generateStableUserId(user.role, cleanEmail),
      email: cleanEmail,
      fullName: user.fullName.trim(),
      role: user.role,
      password: user.password,
      phone: user.phone?.trim(),
    };

    const updated = [newUser, ...current];
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return { success: true, user: newUser };
  } catch (e) {
    console.error('Error saving user to storage:', e);
    return { success: false, error: 'Gagal menyimpan akun baru.' };
  }
};

export interface VerificationResult {
  success: boolean;
  user?: RegisteredAccount;
  error?: string;
}

export const verifyCredentials = (
  email: string,
  passwordInput: string,
  expectedRole?: 'buyer' | 'admin_jastiper'
): VerificationResult => {
  const cleanEmail = email.trim().toLowerCase();
  const users = getRegisteredUsers();
  const matchedUser = users.find(u => u.email.trim().toLowerCase() === cleanEmail);

  if (!matchedUser) {
    return {
      success: false,
      error: `Akun dengan email "${cleanEmail}" belum terdaftar. Silakan buat akun baru terlebih dahulu.`,
    };
  }

  // Strictly verify password!
  if (matchedUser.password && matchedUser.password !== passwordInput) {
    return {
      success: false,
      error: 'Kata sandi yang Anda masukkan salah. Silakan periksa kembali huruf besar/kecil atau buat akun baru.',
    };
  }

  // Strictly verify role if specified!
  if (expectedRole && matchedUser.role !== expectedRole) {
    const roleName = matchedUser.role === 'admin_jastiper' ? 'Penjual' : 'Pembeli';
    const attemptedRole = expectedRole === 'admin_jastiper' ? 'Penjual' : 'Pembeli';
    return {
      success: false,
      error: `Email ini terdaftar sebagai "${roleName}", tetapi Anda memilih "${attemptedRole}". Silakan pilih tipe akun yang sesuai.`,
    };
  }

  return {
    success: true,
    user: matchedUser,
  };
};

export const updateUserPassword = (email: string, newPassword: string): boolean => {
  try {
    const current = getRegisteredUsers();
    const cleanEmail = email.trim().toLowerCase();
    const userIndex = current.findIndex(u => u.email.trim().toLowerCase() === cleanEmail);
    if (userIndex === -1) return false;
    current[userIndex].password = newPassword;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
    return true;
  } catch (e) {
    console.error('Error updating password:', e);
    return false;
  }
};

export const updateRegisteredUserProfile = (
  userId: string,
  oldEmail: string,
  updates: { fullName: string; email: string; phone?: string; newPassword?: string }
): void => {
  try {
    const current = getRegisteredUsers();
    const cleanOldEmail = oldEmail.trim().toLowerCase();
    const cleanNewEmail = updates.email.trim().toLowerCase();
    const idx = current.findIndex(
      u => u.id === userId || u.email.trim().toLowerCase() === cleanOldEmail
    );
    if (idx === -1) return;

    current[idx] = {
      ...current[idx],
      fullName: updates.fullName.trim(),
      email: cleanNewEmail,
      phone: updates.phone?.trim() ?? current[idx].phone,
      password: updates.newPassword ? updates.newPassword : current[idx].password,
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch (e) {
    console.error('Error updating profile in storage:', e);
  }
};
