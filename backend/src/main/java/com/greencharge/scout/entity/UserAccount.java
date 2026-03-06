package com.greencharge.scout.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "user_accounts", indexes = {
    @Index(name = "idx_user_email", columnList = "emailKey", unique = true)
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UserAccount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Lowercase email/username for lookups (unique). */
    @Column(nullable = false, unique = true, length = 255)
    private String emailKey;

    /** Display username (e.g. a1raychaudhuri@ucsd.edu). */
    @Column(nullable = false, length = 255)
    private String username;

    @Column(nullable = false, length = 255)
    private String password;
}
