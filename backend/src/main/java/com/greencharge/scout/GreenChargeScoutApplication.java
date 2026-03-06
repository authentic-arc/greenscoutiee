package com.greencharge.scout;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class GreenChargeScoutApplication {

    public static void main(String[] args) {
        SpringApplication.run(GreenChargeScoutApplication.class, args);
    }
}
