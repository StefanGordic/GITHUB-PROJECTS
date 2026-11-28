package com.example.oopim_projekat

import android.content.Context
import com.google.firebase.database.FirebaseDatabase
import java.time.LocalDate
import java.time.format.DateTimeFormatter
import java.util.Locale

object VacationNotificationHelper {

    private val database =
        FirebaseDatabase.getInstance().reference

    private val dateFormatter =
        DateTimeFormatter.ofPattern(
            "dd.MM.yyyy.",
            Locale.getDefault()
        )

    fun createDueVacationNotificationsForUser(
        context: Context,
        username: String,
        onComplete: (() -> Unit)? = null
    ) {
        if (username.isEmpty()) {
            onComplete?.invoke()
            return
        }

        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->

                val today =
                    LocalDate.now()

                val possibleUpdates =
                    mutableMapOf<String, Any>()

                for (child in snapshot.children) {
                    val request =
                        child.getValue(LeaveRequest::class.java)
                            ?: continue

                    if (request.requestId.isEmpty()) {
                        request.requestId =
                            child.key ?: ""
                    }

                    if (request.username != username) {
                        continue
                    }

                    if (request.status != "ODOBREN") {
                        continue
                    }

                    val startDate =
                        parseDate(request.dateFrom)
                            ?: continue

                    val endDate =
                        parseDate(request.dateTo)
                            ?: continue

                    val startReminderDate =
                        startDate.minusDays(1)

                    val endReminderDate =
                        endDate.minusDays(1)

                    if (!today.isBefore(startReminderDate)) {
                        val notificationId =
                            "absence_start_${request.requestId}"

                        val notification =
                            createStartNotification(
                                notificationId = notificationId,
                                request = request,
                                startDate = startDate,
                                today = today
                            )

                        possibleUpdates["notifications/$notificationId"] =
                            notification
                    }

                    if (!today.isBefore(endReminderDate)) {
                        val notificationId =
                            "absence_end_${request.requestId}"

                        val notification =
                            createEndNotification(
                                notificationId = notificationId,
                                request = request,
                                endDate = endDate,
                                today = today
                            )

                        possibleUpdates["notifications/$notificationId"] =
                            notification
                    }
                }

                if (possibleUpdates.isEmpty()) {
                    onComplete?.invoke()
                    return@addOnSuccessListener
                }

                createOnlyMissingNotifications(
                    possibleUpdates,
                    onComplete
                )
            }
            .addOnFailureListener {
                onComplete?.invoke()
            }
    }

    fun createDueVacationNotificationsForAllUsers(
        onComplete: (() -> Unit)? = null
    ) {
        database.child("leaveRequests")
            .get()
            .addOnSuccessListener { snapshot ->

                val today =
                    LocalDate.now()

                val possibleUpdates =
                    mutableMapOf<String, Any>()

                for (child in snapshot.children) {
                    val request =
                        child.getValue(LeaveRequest::class.java)
                            ?: continue

                    if (request.requestId.isEmpty()) {
                        request.requestId =
                            child.key ?: ""
                    }

                    if (request.username.isEmpty()) {
                        continue
                    }

                    if (request.status != "ODOBREN") {
                        continue
                    }

                    val startDate =
                        parseDate(request.dateFrom)
                            ?: continue

                    val endDate =
                        parseDate(request.dateTo)
                            ?: continue

                    val startReminderDate =
                        startDate.minusDays(1)

                    val endReminderDate =
                        endDate.minusDays(1)

                    if (!today.isBefore(startReminderDate)) {
                        val notificationId =
                            "absence_start_${request.requestId}"

                        val notification =
                            createStartNotification(
                                notificationId = notificationId,
                                request = request,
                                startDate = startDate,
                                today = today
                            )

                        possibleUpdates["notifications/$notificationId"] =
                            notification
                    }

                    if (!today.isBefore(endReminderDate)) {
                        val notificationId =
                            "absence_end_${request.requestId}"

                        val notification =
                            createEndNotification(
                                notificationId = notificationId,
                                request = request,
                                endDate = endDate,
                                today = today
                            )

                        possibleUpdates["notifications/$notificationId"] =
                            notification
                    }
                }

                if (possibleUpdates.isEmpty()) {
                    onComplete?.invoke()
                    return@addOnSuccessListener
                }

                createOnlyMissingNotifications(
                    possibleUpdates,
                    onComplete
                )
            }
            .addOnFailureListener {
                onComplete?.invoke()
            }
    }

    private fun createOnlyMissingNotifications(
        possibleUpdates: Map<String, Any>,
        onComplete: (() -> Unit)?
    ) {
        database.child("notifications")
            .get()
            .addOnSuccessListener { notificationsSnapshot ->

                val finalUpdates =
                    mutableMapOf<String, Any>()

                for ((path, notification) in possibleUpdates) {
                    val notificationId =
                        path.substringAfterLast("/")

                    if (!notificationsSnapshot.hasChild(notificationId)) {
                        finalUpdates[path] =
                            notification
                    }
                }

                if (finalUpdates.isEmpty()) {
                    onComplete?.invoke()
                    return@addOnSuccessListener
                }

                database.updateChildren(finalUpdates)
                    .addOnCompleteListener {
                        onComplete?.invoke()
                    }
            }
            .addOnFailureListener {
                onComplete?.invoke()
            }
    }

    private fun createStartNotification(
        notificationId: String,
        request: LeaveRequest,
        startDate: LocalDate,
        today: LocalDate
    ): AdminNotification {
        val typeText =
            request.type.lowercase()

        val title =
            if (today.isBefore(startDate)) {
                "Odsustvo počinje sutra"
            } else {
                "Obaveštenje o početku odsustva"
            }

        val message =
            if (today.isBefore(startDate)) {
                "Vaše odsustvo tipa $typeText počinje sutra, ${request.dateFrom}."
            } else {
                "Vaše odsustvo tipa $typeText je počelo dana ${request.dateFrom}."
            }

        return AdminNotification(
            notificationId = notificationId,
            title = title,
            message = message,
            username = request.username,
            requestId = request.requestId,
            status = "NOVO",
            createdAt = System.currentTimeMillis()
        )
    }

    private fun createEndNotification(
        notificationId: String,
        request: LeaveRequest,
        endDate: LocalDate,
        today: LocalDate
    ): AdminNotification {
        val typeText =
            request.type.lowercase()

        val title =
            if (today.isBefore(endDate)) {
                "Odsustvo se završava sutra"
            } else {
                "Obaveštenje o završetku odsustva"
            }

        val message =
            if (today.isBefore(endDate)) {
                "Vaše odsustvo tipa $typeText se završava sutra, ${request.dateTo}."
            } else {
                "Vaše odsustvo tipa $typeText se završilo dana ${request.dateTo}."
            }

        return AdminNotification(
            notificationId = notificationId,
            title = title,
            message = message,
            username = request.username,
            requestId = request.requestId,
            status = "NOVO",
            createdAt = System.currentTimeMillis()
        )
    }

    private fun parseDate(
        value: String
    ): LocalDate? {
        return try {
            LocalDate.parse(
                value,
                dateFormatter
            )
        } catch (e: Exception) {
            null
        }
    }
}