package com.foodgo.review_service.web;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/reviews")
public class PingController {

    @GetMapping("/ping")
    public String ping() {
        return "pong";
    }
}