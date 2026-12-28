package tn.esprit.foodgo.order_service.exception;

public class RestaurantServiceUnavailableException extends RuntimeException {
    public RestaurantServiceUnavailableException() {
        super("restaurant-service est indisponible, réessayez plus tard");
    }
}
