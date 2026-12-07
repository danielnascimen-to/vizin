package com.vizin;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class VizinApplication {
    public static void main(String[] args) {
        SpringApplication.run(VizinApplication.class, args);
    }
}
