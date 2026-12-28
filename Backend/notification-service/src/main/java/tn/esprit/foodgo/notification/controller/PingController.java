package tn.esprit.foodgo.notification.controller;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

/** Test simple : le service répond-il ? */
@RestController
@RequestMapping("/api/notifications")
public class PingController {

    @GetMapping("/ping")
    public String ping() {
        return "pong";
    }
}
