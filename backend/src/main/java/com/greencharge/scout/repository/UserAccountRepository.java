package com.greencharge.scout.repository;

import com.greencharge.scout.entity.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface UserAccountRepository extends JpaRepository<UserAccount, Long> {

    Optional<UserAccount> findByEmailKey(String emailKey);

    boolean existsByEmailKey(String emailKey);
}
