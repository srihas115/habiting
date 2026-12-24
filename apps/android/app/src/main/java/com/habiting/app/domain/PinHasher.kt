package com.habiting.app.domain

import java.security.MessageDigest
import java.security.SecureRandom

object PinHasher {
    private val pinRegex = Regex("^\\d{4}$")
    private val storedRegex = Regex("^[0-9a-f]{16}:[0-9a-f]{64}$")
    private val random = SecureRandom()

    fun isValidPin(pin: String): Boolean = pinRegex.matches(pin)

    fun createPinHash(pin: String): String {
        require(isValidPin(pin)) { "PIN must be 4 digits." }
        val saltBytes = ByteArray(8)
        random.nextBytes(saltBytes)
        val salt = saltBytes.toHex()
        val hash = sha256Hex("$salt:$pin")
        return "$salt:$hash"
    }

    fun verifyPinHash(pin: String, stored: String): Boolean {
        if (!isValidPin(pin) || !storedRegex.matches(stored)) return false
        val parts = stored.split(":")
        if (parts.size != 2) return false
        val salt = parts[0]
        val expected = parts[1]
        val actual = sha256Hex("$salt:$pin")
        if (actual.length != expected.length) return false
        var diff = 0
        for (i in actual.indices) {
            diff = diff or (actual[i].code xor expected[i].code)
        }
        return diff == 0
    }

    private fun sha256Hex(input: String): String {
        val digest = MessageDigest.getInstance("SHA-256")
            .digest(input.toByteArray(Charsets.UTF_8))
        return digest.toHex()
    }

    private fun ByteArray.toHex(): String =
        joinToString("") { "%02x".format(it) }
}
