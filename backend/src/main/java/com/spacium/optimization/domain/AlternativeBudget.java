package com.spacium.optimization.domain;

/** Shared by all alternative strategies in one proposal search. */
final class AlternativeBudget {
    private final long evaluationLimit;
    private final long contactLimit;
    private long evaluations;
    private long contacts;

    AlternativeBudget(long evaluationLimit, long contactLimit) {
        this.evaluationLimit = evaluationLimit;
        this.contactLimit = contactLimit;
    }

    void requireEvaluation() {
        if (evaluations == evaluationLimit) throw new Exhausted();
    }

    void evaluate() {
        requireEvaluation();
        evaluations++;
    }

    void contact() {
        if (contacts == contactLimit) throw new Exhausted();
        contacts++;
    }

    /** Allows an interrupted strategy to be discarded without publishing a budget-induced partial result. */
    static final class Exhausted extends RuntimeException {
        Exhausted() {
            super(null, null, false, false);
        }
    }

    long evaluations() { return evaluations; }
    long contacts() { return contacts; }
}
