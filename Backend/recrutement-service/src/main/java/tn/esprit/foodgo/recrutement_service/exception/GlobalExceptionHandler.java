package tn.esprit.foodgo.recrutement_service.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

import java.util.LinkedHashMap;
import java.util.Map;

/** Transforme les erreurs en réponses JSON claires (format ProblemDetail). */
@RestControllerAdvice
public class GlobalExceptionHandler {

    // 404 : candidature inexistante
    @ExceptionHandler(CandidatureNotFoundException.class)
    public ProblemDetail handleNotFound(CandidatureNotFoundException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, ex.getMessage());
        pd.setTitle("Candidature introuvable");
        return pd;
    }

    // 409 : changement de statut interdit
    @ExceptionHandler(InvalidStatusTransitionException.class)
    public ProblemDetail handleTransition(InvalidStatusTransitionException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, ex.getMessage());
        pd.setTitle("Changement de statut interdit");
        return pd;
    }

    // 400 : champs invalides (@NotBlank, @Pattern...)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ProblemDetail handleValidation(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new LinkedHashMap<>();
        for (FieldError fe : ex.getBindingResult().getFieldErrors()) {
            errors.putIfAbsent(fe.getField(), fe.getDefaultMessage());
        }
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST, "Données invalides");
        pd.setTitle("Validation échouée");
        pd.setProperty("errors", errors);
        return pd;
    }

    // 400 : JSON illisible ou valeur inconnue (ex. type "CHAUFFEUR")
    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ProblemDetail handleBadJson(HttpMessageNotReadableException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "JSON invalide : vérifiez les champs (type = LIVREUR ou RESTAURANT, status = ACCEPTEE ou REFUSEE)");
        pd.setTitle("Requête invalide");
        return pd;
    }

    // 400 : paramètre ?type= inconnu
    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ProblemDetail handleBadParam(MethodArgumentTypeMismatchException ex) {
        ProblemDetail pd = ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,
                "Valeur invalide pour '" + ex.getName() + "' : " + ex.getValue());
        pd.setTitle("Paramètre invalide");
        return pd;
    }
}
