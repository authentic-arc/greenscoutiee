package com.greencharge.scout.service;

import com.greencharge.scout.entity.UserAccount;
import com.greencharge.scout.repository.UserAccountRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * User signup/login backed by SQL (H2 or PostgreSQL).
 * Cleared when leaderboard is cleared so everyone must sign up again.
 */
@Service
@RequiredArgsConstructor
public class UserAuthService {

    private final UserAccountRepository userRepo;

    @Transactional
    public boolean register(String username, String password) {
        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            return false;
        }
        String key = username.trim().toLowerCase();
        if (userRepo.existsByEmailKey(key)) {
            return false; // already registered (existing email/username)
        }
        UserAccount u = UserAccount.builder()
            .emailKey(key)
            .username(username.trim())
            .password(password)
            .build();
        userRepo.save(u);
        return true;
    }

    public boolean validate(String username, String password) {
        if (username == null || password == null) {
            return false;
        }
        String key = username.trim().toLowerCase();
        return userRepo.findByEmailKey(key)
            .map(u -> u.getPassword().equals(password))
            .orElse(false);
    }

    /** Clear all users (called when leaderboard is cleared). */
    @Transactional
    public void clearAll() {
        userRepo.deleteAll();
    }
}
