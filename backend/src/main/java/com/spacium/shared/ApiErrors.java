package com.spacium.shared;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.http.*;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
@RestControllerAdvice
public class ApiErrors {
    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    ProblemDetail uploadSize(Exception ex){return ProblemDetail.forStatusAndDetail(HttpStatus.PAYLOAD_TOO_LARGE,"Upload exceeds the configured multipart size limit");}
    @ExceptionHandler(org.springframework.security.core.AuthenticationException.class)
    ProblemDetail credentials(Exception ex){return ProblemDetail.forStatusAndDetail(HttpStatus.UNAUTHORIZED,"Invalid email or password");}
    @ExceptionHandler(org.springframework.dao.DuplicateKeyException.class)
    ProblemDetail duplicate(Exception ex){return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,"This record already exists");}
    @ExceptionHandler(IllegalArgumentException.class)
    ProblemDetail invalid(IllegalArgumentException ex) { return ProblemDetail.forStatusAndDetail(HttpStatus.UNPROCESSABLE_ENTITY,ex.getMessage()); }
    @ExceptionHandler(MethodArgumentNotValidException.class)
    ProblemDetail fields(MethodArgumentNotValidException ex) {
        return ProblemDetail.forStatusAndDetail(HttpStatus.BAD_REQUEST,ex.getBindingResult().getFieldErrors().stream()
            .map(e -> e.getField()+": "+e.getDefaultMessage()).collect(java.util.stream.Collectors.joining("; ")));
    }
    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    ProblemDetail conflict(Exception ex) { return ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT,"Project changed. Reload before saving."); }
}
