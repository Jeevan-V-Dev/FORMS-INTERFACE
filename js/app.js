$(function () {
    "use strict";

    const $form = $("#registration-form");
    const $formView = $("#form-view");
    const $resultView = $("#result-view");
    const $alertBox = $("#form-alert");
    const $submitBtn = $("#submit-btn");

    const $stepItems = $("#step-nav .step-item");
    const $progressFill = $("#progress-fill");
    const $progressPct = $("#progress-pct");
    const $steps = $(".form-step");

    let currentStep = 1;
    const totalSteps = $steps.length;

    /* ----------------------------------------------------------------------
       Sidebar Progress & Smooth Step Transitions
       ---------------------------------------------------------------------- */
    function updateSidebar(activeStep) {
        const pct = Math.round((activeStep / totalSteps) * 100);
        $progressFill.css("width", pct + "%");
        $progressPct.text(pct + "%");

        $stepItems.each(function () {
            const $item = $(this);
            const stepNum = Number($item.data("step"));

            $item.removeClass("is-active is-done");
            $item.find(".step-trigger").removeAttr("aria-current");

            if (stepNum === activeStep) {
                $item.addClass("is-active");
                $item.find(".step-trigger").attr("aria-current", "step");
            } else if (stepNum < activeStep) {
                $item.addClass("is-done");
            }
        });
    }

    function goToStep(targetStep) {
        if (targetStep === currentStep || targetStep < 1 || targetStep > totalSteps) {
            return;
        }

        const $current = $steps.filter('[data-step="' + currentStep + '"]');
        const $target = $steps.filter('[data-step="' + targetStep + '"]');

        hideAlert();

        $current.stop(true, true).fadeOut(150, function () {
            $current.removeClass("is-active");
            $target.addClass("is-active").hide().fadeIn(220);
            currentStep = targetStep;
            updateSidebar(currentStep);

            $("html, body").animate(
                { scrollTop: Math.max(0, $formView.offset().top - 20) },
                220
            );
        });
    }

    /* ----------------------------------------------------------------------
       Live Draft Summary in Sidebar
       ---------------------------------------------------------------------- */
    function setDraftValue($el, value, fallbackText) {
        const clean = (value || "").trim();
        if (clean) {
            $el.text(clean).removeClass("is-empty");
        } else {
            $el.text(fallbackText).addClass("is-empty");
        }
    }

    function syncDraftSummary() {
        setDraftValue($("#draft-name"), $("#full_name").val(), "Not entered");
        setDraftValue($("#draft-email"), $("#email").val(), "Not entered");
        setDraftValue($("#draft-program"), $("#program").val(), "Not selected");
        setDraftValue(
            $("#draft-mode"),
            $form.find('input[name="study_mode"]:checked').val() || "",
            "Not selected"
        );
    }

    /* ----------------------------------------------------------------------
       Validation
       ---------------------------------------------------------------------- */
    function setFieldError(fieldName, message) {
        const $err = $("#err-" + fieldName);
        const $inputs = $form.find('[name="' + fieldName + '"]');

        $err.text(message || "");
        $inputs.toggleClass("is-invalid", Boolean(message));
    }

    function showAlert(message) {
        $alertBox.text(message).hide().removeClass("is-hidden").slideDown(180);
    }

    function hideAlert() {
        if (!$alertBox.hasClass("is-hidden")) {
            $alertBox.slideUp(150, function () {
                $(this).addClass("is-hidden").text("");
            });
        }
    }

    function validateField(name, value) {
        const trimmed = (value || "").trim();

        switch (name) {
            case "full_name":
                if (!trimmed) return "Please enter your full legal name.";
                if (trimmed.length < 2) return "Name must be at least 2 characters.";
                return "";

            case "email":
                if (!trimmed) return "Please enter your email address.";
                if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(trimmed)) {
                    return "Please enter a valid email address.";
                }
                return "";

            case "phone":
                if (!trimmed) return "Please enter your phone number.";
                if (!/^[+\d\s\-()]{7,20}$/.test(trimmed)) {
                    return "Enter a valid phone number (7–20 characters).";
                }
                return "";

            case "dob":
                if (!trimmed) return "Please select your date of birth.";
                if (new Date(trimmed) >= new Date()) {
                    return "Date of birth must be in the past.";
                }
                return "";

            case "nationality":
                return trimmed ? "" : "Please enter your nationality.";

            case "gender":
                return trimmed ? "" : "Please select a gender option.";

            case "program":
                return trimmed ? "" : "Please select a program.";

            case "study_mode":
                return trimmed ? "" : "Please choose a study mode.";

            case "qualification":
                return trimmed ? "" : "Please select your highest qualification.";

            case "grad_year": {
                if (!trimmed) return "Please enter your passing year.";
                const yr = Number(trimmed);
                if (Number.isNaN(yr) || yr < 1980 || yr > 2030) {
                    return "Enter a valid year between 1980 and 2030.";
                }
                return "";
            }

            case "institution":
                return trimmed ? "" : "Please enter your institution or university.";

            case "score":
                return trimmed ? "" : "Please enter your percentage or CGPA.";

            case "address":
                return trimmed ? "" : "Please enter your street address.";

            case "city":
                return trimmed ? "" : "Please enter your city.";

            case "state":
                return trimmed ? "" : "Please enter your state or province.";

            case "postal_code":
                if (!trimmed) return "Please enter your postal / ZIP code.";
                if (!/^[A-Za-z0-9\s\-]{3,12}$/.test(trimmed)) {
                    return "Please enter a valid postal code.";
                }
                return "";

            case "declaration":
                return $("#declaration").is(":checked")
                    ? ""
                    : "Please accept the declaration to proceed.";

            default:
                return "";
        }
    }

    function validateStep(stepNumber) {
        const stepFields = {
            1: ["full_name", "email", "phone", "dob", "nationality", "gender"],
            2: ["program", "study_mode", "qualification", "grad_year", "institution", "score"],
            3: ["address", "city", "state", "postal_code", "declaration"]
        };

        const fields = stepFields[stepNumber] || [];
        let firstInvalid = null;

        fields.forEach(function (fieldName) {
            let value = "";
            const $el = $form.find('[name="' + fieldName + '"]');

            if ($el.attr("type") === "radio") {
                value = $form.find('input[name="' + fieldName + '"]:checked').val() || "";
            } else if ($el.attr("type") === "checkbox") {
                value = $el.is(":checked") ? "1" : "";
            } else {
                value = $el.val() || "";
            }

            const errorMsg = validateField(fieldName, value);
            setFieldError(fieldName, errorMsg);

            if (errorMsg && !firstInvalid) {
                firstInvalid = $el.first();
            }
        });

        if (firstInvalid) {
            firstInvalid.trigger("focus");
            return false;
        }
        return true;
    }

    /* ----------------------------------------------------------------------
       Interactive UI Bindings
       ---------------------------------------------------------------------- */
    $form.on("change", '.radio-option input[type="radio"]', function () {
        const groupName = $(this).attr("name");
        $form.find('input[name="' + groupName + '"]').each(function () {
            $(this).closest(".radio-option").toggleClass("is-selected", $(this).is(":checked"));
        });
        setFieldError(groupName, "");
        syncDraftSummary();
    });

    $form.on("change", '.check-option input[type="checkbox"]', function () {
        $(this).closest(".check-option").toggleClass("is-selected", $(this).is(":checked"));
    });

    $form.on("input change", "input, select, textarea", function () {
        syncDraftSummary();

        const name = $(this).attr("name");
        if (!name || name === "skills[]") return;

        const $el = $form.find('[name="' + name + '"]');
        let val = "";
        if ($el.attr("type") === "radio") {
            val = $form.find('input[name="' + name + '"]:checked').val() || "";
        } else if ($el.attr("type") === "checkbox") {
            val = $el.is(":checked") ? "1" : "";
        } else {
            val = $(this).val() || "";
        }

        if ($el.hasClass("is-invalid")) {
            setFieldError(name, validateField(name, val));
        }
    });

    $("#bio").on("input", function () {
        $("#bio-count").text($(this).val().length);
    });

    $form.on("click", ".btn-next", function () {
        const nextStep = Number($(this).data("next"));
        if (validateStep(currentStep)) {
            goToStep(nextStep);
        }
    });

    $form.on("click", ".btn-prev", function () {
        const prevStep = Number($(this).data("prev"));
        goToStep(prevStep);
    });

    $(".step-trigger").on("click", function () {
        const targetStep = Number($(this).data("step"));
        if (targetStep < currentStep) {
            goToStep(targetStep);
        } else if (targetStep > currentStep) {
            for (let s = currentStep; s < targetStep; s++) {
                if (!validateStep(s)) {
                    if (s !== currentStep) goToStep(s);
                    return;
                }
            }
            goToStep(targetStep);
        }
    });

    /* ----------------------------------------------------------------------
       AJAX Submit to process.php & Render Confirmation Slip
       ---------------------------------------------------------------------- */
    function renderReceipt(app) {
        const isPreview = Boolean(app.is_preview);

        $("#res-status-text").text(
            isPreview
                ? "Status: Formatted Preview (Local Browser)"
                : "Status: Submitted & Recorded"
        );
        $("#preview-notice").toggleClass("is-hidden", !isPreview);

        $("#res-ref-id").text(app.reference_id);
        $("#res-full-name").text(app.full_name);
        $("#res-timestamp").text(app.submitted_at);

        $("#out-full_name").text(app.full_name);
        $("#out-email").text(app.email);
        $("#out-phone").text(app.phone);
        $("#out-dob").text(app.dob_formatted || app.dob);
        $("#out-gender").text(app.gender);
        $("#out-nationality").text(app.nationality);

        $("#out-program").text(app.program);
        $("#out-study_mode").text(app.study_mode);
        $("#out-qualification").text(app.qualification);
        $("#out-grad_year").text(app.grad_year);
        $("#out-institution").text(app.institution);
        $("#out-score").text(app.score);

        $("#out-full-address").text(
            app.address + ", " + app.city + ", " + app.state + " - " + app.postal_code
        );

        const $skillsCell = $("#out-skills").empty();
        if (Array.isArray(app.skills) && app.skills.length > 0) {
            app.skills.forEach(function (skill) {
                $("<span>").addClass("skill-tag").text(skill).appendTo($skillsCell);
            });
        } else {
            $skillsCell.text("None selected");
        }

        const bioText = app.bio && app.bio.trim() ? app.bio : "None provided";
        $("#out-bio").text(bioText);
    }

    function showReceiptView(app) {
        renderReceipt(app);
        $formView.fadeOut(200, function () {
            $resultView.removeClass("is-hidden").hide().fadeIn(280);
            $("html, body").animate({ scrollTop: 0 }, 240);
        });
    }

    function formatLocalDate(isoDate) {
        if (!isoDate) return "";
        const parts = isoDate.split("-");
        if (parts.length !== 3) return isoDate;
        const d = new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
        if (Number.isNaN(d.getTime())) return isoDate;
        return d.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    }

    function buildLocalFallbackApplication() {
        const skills = [];
        $form.find('input[name="skills[]"]:checked').each(function () {
            skills.push($(this).val());
        });

        const dobRaw = ($("#dob").val() || "").trim();
        const randomCode = Math.floor(100000 + Math.random() * 900000);
        const now = new Date();

        return {
            is_preview: true,
            reference_id: "REG-" + now.getFullYear() + "-" + randomCode,
            submitted_at: now.toLocaleString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true
            }),
            full_name: ($("#full_name").val() || "").trim(),
            email: ($("#email").val() || "").trim(),
            phone: ($("#phone").val() || "").trim(),
            dob: dobRaw,
            dob_formatted: formatLocalDate(dobRaw),
            nationality: ($("#nationality").val() || "").trim(),
            gender: $form.find('input[name="gender"]:checked').val() || "",
            program: ($("#program").val() || "").trim(),
            study_mode: $form.find('input[name="study_mode"]:checked').val() || "",
            qualification: ($("#qualification").val() || "").trim(),
            grad_year: ($("#grad_year").val() || "").trim(),
            institution: ($("#institution").val() || "").trim(),
            score: ($("#score").val() || "").trim(),
            address: ($("#address").val() || "").trim(),
            city: ($("#city").val() || "").trim(),
            state: ($("#state").val() || "").trim(),
            postal_code: ($("#postal_code").val() || "").trim(),
            skills: skills,
            bio: ($("#bio").val() || "").trim()
        };
    }

    function setSubmitting(isLoading) {
        $submitBtn.toggleClass("is-loading", isLoading).prop("disabled", isLoading);
        $submitBtn.find(".btn-text").text(isLoading ? "Submitting..." : "Submit Application");
    }

    $form.on("submit", function (e) {
        e.preventDefault();
        hideAlert();

        for (let s = 1; s <= totalSteps; s++) {
            if (!validateStep(s)) {
                if (s !== currentStep) goToStep(s);
                return;
            }
        }

        if (window.location.protocol === "file:") {
            showReceiptView(buildLocalFallbackApplication());
            return;
        }

        setSubmitting(true);

        $.ajax({
            url: $form.attr("action"),
            type: "POST",
            data: $form.serialize(),
            dataType: "json",
            headers: {
                Accept: "application/json"
            }
        })
            .done(function (response) {
                if (response && response.success && response.application) {
                    showReceiptView(response.application);
                } else {
                    showAlert((response && response.message) || "Unable to submit application.");
                }
            })
            .fail(function (xhr) {
                const res = xhr.responseJSON;
                if (res && res.errors) {
                    const stepByField = {
                        full_name: 1, email: 1, phone: 1, dob: 1, nationality: 1, gender: 1,
                        program: 2, study_mode: 2, qualification: 2, grad_year: 2, institution: 2, score: 2,
                        address: 3, city: 3, state: 3, postal_code: 3, declaration: 3
                    };
                    let earliestStep = 3;

                    $.each(res.errors, function (field, msg) {
                        setFieldError(field, msg);
                        if (stepByField[field] && stepByField[field] < earliestStep) {
                            earliestStep = stepByField[field];
                        }
                    });

                    if (earliestStep !== currentStep) {
                        goToStep(earliestStep);
                    }
                    showAlert(res.message || "Please fix the highlighted fields and try again.");
                } else {
                    const noPhpServer =
                        xhr.status === 0 ||
                        xhr.status === 405 ||
                        xhr.status === 501 ||
                        (xhr.responseText && xhr.responseText.indexOf("<?php") !== -1);

                    if (noPhpServer) {
                        showReceiptView(buildLocalFallbackApplication());
                    } else {
                        showAlert(
                            "Unable to process the application via process.php (HTTP " + xhr.status + ")."
                        );
                    }
                }
            })
            .always(function () {
                setSubmitting(false);
            });
    });

    $("#print-btn").on("click", function () {
        window.print();
    });

    $("#reset-btn").on("click", function () {
        $resultView.fadeOut(180, function () {
            $resultView.addClass("is-hidden");

            $form[0].reset();
            $form.find(".radio-option, .check-option").removeClass("is-selected");
            $form.find(".is-invalid").removeClass("is-invalid");
            $form.find(".error-msg").text("");
            $("#bio-count").text("0");
            hideAlert();
            syncDraftSummary();

            $steps.removeClass("is-active").hide();
            $steps.filter('[data-step="1"]').addClass("is-active").show();
            currentStep = 1;
            updateSidebar(1);

            $formView.fadeIn(240);
            $("html, body").animate({ scrollTop: 0 }, 220);
        });
    });

    updateSidebar(1);
    syncDraftSummary();
});
